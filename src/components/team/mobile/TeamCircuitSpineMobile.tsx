"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  Camera,
  Cpu,
  LayoutGrid,
  List,
  Layers,
  PenTool,
  Radio,
  Search,
  Terminal,
  Users,
  X,
} from "lucide-react";
import {
  getMemberMonogram,
  getTierDisplayLabel,
  isPlaceholderMember,
  TEAM_DOMAINS,
  type MeshTeamMember,
  type TeamDomain,
} from "../mesh/team-mesh-types";
import { TeamDivisionBackdrop } from "./TeamDivisionBackdrop";
import { TeamDossierSheet } from "./TeamDossierSheet";
import "./bc-team-m.css";

type MobileView = "scene" | "grid" | "list";

const PORTRAIT_BACKDROPS = [
  "/images/team/pcb-board-texture.webp",
  "/images/team/robotic-gantry-arm.webp",
  "/images/team/mesh-bench-backdrop.webp",
  "/images/team/qfp-chip-die.webp",
  "/images/team/copper-trace-overlay.webp",
] as const;

const DIVISION_ICONS: Record<TeamDomain, React.ComponentType<{ className?: string }>> = {
  "Hardware & Robotics": Cpu,
  "Embedded & IoT": Radio,
  "Software & Web": Terminal,
  "Industrial Design": PenTool,
  "Events & Community": Users,
  Media: Camera,
};

const DIVISION_SHORT: Record<TeamDomain, string> = {
  "Hardware & Robotics": "ROBOTICS",
  "Embedded & IoT": "IoT",
  "Software & Web": "WEB",
  "Industrial Design": "CAD",
  "Events & Community": "EVENTS",
  Media: "MEDIA",
};

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedSnapshot() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface TeamCircuitSpineMobileProps {
  members: MeshTeamMember[];
}

export function TeamCircuitSpineMobile({ members }: TeamCircuitSpineMobileProps) {
  const reducedMotion = useSyncExternalStore(subscribeReduced, getReducedSnapshot, () => false);
  const rootRef = useRef<HTMLDivElement>(null);
  const chapterRefs = useRef<Array<HTMLElement | null>>([]);
  const deckRefs = useRef<Array<HTMLDivElement | null>>([]);
  const spinePathRefs = useRef<Array<SVGPathElement | null>>([]);
  const triggerCardRef = useRef<HTMLElement | null>(null);
  const userInteractedRef = useRef(false);

  const [tier, setTier] = useState<"HIGH" | "LOW">("HIGH");
  const [viewMode, setViewMode] = useState<MobileView>("scene");
  const [activeChapterIdx, setActiveChapterIdx] = useState(0);
  const [activeCardByChapter, setActiveCardByChapter] = useState<Record<number, number>>({});
  const [poweredCards, setPoweredCards] = useState<Record<string, boolean>>({});
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  const [selectedMember, setSelectedMember] = useState<MeshTeamMember | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Group all 50 members by existing 6 divisions
  const chapters = useMemo(() => {
    return TEAM_DOMAINS.map((domain, idx) => ({
      index: idx,
      domain,
      short: DIVISION_SHORT[domain],
      members: members.filter((m) => m.team === domain),
    }));
  }, [members]);

  // Flat ordered list for Prev/Next stepping in Dossier
  const flatMembers = useMemo(
    () => chapters.flatMap((c) => c.members),
    [chapters]
  );

  // Hardware tier evaluation
  useEffect(() => {
    const nav = navigator as Navigator & {
      deviceMemory?: number;
      connection?: { saveData?: boolean };
    };
    const cores = navigator.hardwareConcurrency ?? 8;
    const memory = nav.deviceMemory ?? 8;
    const saveData = Boolean(nav.connection?.saveData);
    const id = requestAnimationFrame(() => {
      if (reducedMotion || cores <= 4 || memory <= 4 || saveData) {
        setTier("LOW");
      } else {
        setTier("HIGH");
      }
    });
    return () => cancelAnimationFrame(id);
  }, [reducedMotion]);

  // Mark user interaction so navigator.vibrate only triggers post-gesture
  useEffect(() => {
    const onGesture = () => {
      userInteractedRef.current = true;
    };
    window.addEventListener("pointerdown", onGesture, { once: true, passive: true });
    window.addEventListener("touchstart", onGesture, { once: true, passive: true });
    return () => {
      window.removeEventListener("pointerdown", onGesture);
      window.removeEventListener("touchstart", onGesture);
    };
  }, []);

  // Track active chapter via IntersectionObserver & scrub spine SVG trace via GSAP ScrollTrigger
  useEffect(() => {
    if (viewMode !== "scene") return;

    const els = chapterRefs.current.filter((e): e is HTMLElement => Boolean(e));
    if (els.length === 0) return;

    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible[0]) {
          const idx = Number(visible[0].target.getAttribute("data-chapter-idx"));
          if (!Number.isNaN(idx)) {
            setActiveChapterIdx(idx);
            const firstMember = chapters[idx]?.members[0];
            if (firstMember) {
              setPoweredCards((prev) =>
                prev[firstMember.id] ? prev : { ...prev, [firstMember.id]: true }
              );
            }
          }
        }
      },
      { rootMargin: "-20% 0px -35% 0px", threshold: [0.1, 0.35, 0.6] }
    );

    els.forEach((el) => obs.observe(el));

    if (reducedMotion) {
      return () => obs.disconnect();
    }

    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !rootRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        ctx = gsap.context(() => {
          spinePathRefs.current.forEach((pathEl, idx) => {
            const chapterEl = chapterRefs.current[idx];
            if (!pathEl || !chapterEl) return;
            gsap.fromTo(
              pathEl,
              { strokeDashoffset: 360 },
              {
                strokeDashoffset: 0,
                ease: "none",
                scrollTrigger: {
                  trigger: chapterEl,
                  start: "top 82%",
                  end: "top 20%",
                  scrub: 0.4,
                },
              }
            );
          });
        }, rootRef);
      }
    );

    return () => {
      cancelled = true;
      obs.disconnect();
      ctx?.revert();
    };
  }, [viewMode, chapters, reducedMotion]);

  // Focus search input when sheet opens
  useEffect(() => {
    if (!searchOpen) return;
    const t = window.setTimeout(() => searchInputRef.current?.focus(), 40);
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("keydown", onEsc);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onEsc);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!mapOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMapOpen(false);
    };
    document.addEventListener("keydown", onEsc);
    return () => document.removeEventListener("keydown", onEsc);
  }, [mapOpen]);

  const jumpToChapter = useCallback((chapterIdx: number) => {
    setViewMode("scene");
    requestAnimationFrame(() => {
      const el = chapterRefs.current[chapterIdx];
      el?.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    });
  }, [reducedMotion]);

  const jumpToMember = useCallback(
    (member: MeshTeamMember) => {
      const chapterIdx = chapters.findIndex((c) => c.domain === member.team);
      if (chapterIdx === -1) return;
      const cardIdx = chapters[chapterIdx].members.findIndex((m) => m.id === member.id);
      setViewMode("scene");
      setMapOpen(false);
      setSearchOpen(false);
      setHighlightedId(member.id);
      setActiveChapterIdx(chapterIdx);
      setActiveCardByChapter((prev) => ({ ...prev, [chapterIdx]: Math.max(0, cardIdx) }));
      setPoweredCards((prev) => ({ ...prev, [member.id]: true }));

      requestAnimationFrame(() => {
        chapterRefs.current[chapterIdx]?.scrollIntoView({
          behavior: reducedMotion ? "auto" : "smooth",
          block: "start",
        });
        const deck = deckRefs.current[chapterIdx];
        if (deck && cardIdx >= 0) {
          const cardEl = deck.children[cardIdx] as HTMLElement | undefined;
          cardEl?.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            inline: "center",
            block: "nearest",
          });
        }
      });

      window.setTimeout(() => {
        setHighlightedId((curr) => (curr === member.id ? null : curr));
      }, 2200);
    },
    [chapters, reducedMotion]
  );

  const handleDeckScroll = (chapterIdx: number) => {
    const deck = deckRefs.current[chapterIdx];
    if (!deck) return;
    const cards = Array.from(deck.children) as HTMLElement[];
    if (cards.length === 0) return;

    const deckCenter = deck.scrollLeft + deck.clientWidth / 2;
    let closestIdx = 0;
    let minDist = Infinity;
    cards.forEach((card, i) => {
      const cardCenter = card.offsetLeft + card.offsetWidth / 2;
      const dist = Math.abs(cardCenter - deckCenter);
      if (dist < minDist) {
        minDist = dist;
        closestIdx = i;
      }
    });

    setActiveCardByChapter((prev) => {
      if (prev[chapterIdx] === closestIdx) return prev;
      if (userInteractedRef.current && "vibrate" in navigator) {
        try {
          navigator.vibrate(8);
        } catch {
          // Ignore unsupported vibrate
        }
      }
      const m = chapters[chapterIdx]?.members[closestIdx];
      if (m) {
        setPoweredCards((p) => (p[m.id] ? p : { ...p, [m.id]: true }));
      }
      return { ...prev, [chapterIdx]: closestIdx };
    });
  };

  const handleDeckKeyDown = (
    e: React.KeyboardEvent<HTMLDivElement>,
    chapterIdx: number
  ) => {
    const count = chapters[chapterIdx]?.members.length ?? 0;
    if (count === 0) return;
    const current = activeCardByChapter[chapterIdx] ?? 0;
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = Math.min(count - 1, current + 1);
      const cardEl = deckRefs.current[chapterIdx]?.children[next] as HTMLElement | undefined;
      cardEl?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      cardEl?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = Math.max(0, current - 1);
      const cardEl = deckRefs.current[chapterIdx]?.children[prev] as HTMLElement | undefined;
      cardEl?.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
      cardEl?.focus();
    }
  };

  const handleViewSwitch = (next: MobileView) => {
    const y = window.scrollY;
    setViewMode(next);
    requestAnimationFrame(() => window.scrollTo(0, y));
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return members;
    return members.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.team.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q))
    );
  }, [members, searchQuery]);

  const activeMemberIndex = selectedMember
    ? flatMembers.findIndex((m) => m.id === selectedMember.id)
    : -1;

  const activeChapterMemberIdx = activeCardByChapter[activeChapterIdx] ?? 0;
  const activeGlobalMemberId =
    chapters[activeChapterIdx]?.members[activeChapterMemberIdx]?.id ?? members[0]?.id;

  return (
    <div ref={rootRef} data-tier={tier} className="bc-team-m min-h-svh">
      {/* Top Sticky Control Bar + 56px Constellation Locator */}
      <div className="sticky top-16 z-40 border-b border-[rgba(243,241,234,0.1)] bg-[#07090B]/90 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          {/* View Toggle: SCENE | GRID | LIST */}
          <div
            role="tablist"
            aria-label="Mobile team view mode"
            className="inline-flex rounded-lg border border-[rgba(243,241,234,0.14)] bg-[#12161A] p-1"
          >
            {(
              [
                { id: "scene", label: "SCENE", Icon: Layers },
                { id: "grid", label: "GRID", Icon: LayoutGrid },
                { id: "list", label: "LIST", Icon: List },
              ] as const
            ).map(({ id, label, Icon }) => {
              const active = viewMode === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleViewSwitch(id)}
                  className={`inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded px-2.5 font-mono text-[10px] font-bold tracking-wider transition-colors ${
                    active ? "bg-[#E8672A] text-[#07090B]" : "text-[#8A9199]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {/* Search Sheet Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search 50 team members"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[rgba(243,241,234,0.16)] bg-[#12161A] text-[#F3F1EA]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>

            {/* 56px Sticky Constellation Locator */}
            <button
              type="button"
              onClick={() => setMapOpen(true)}
              aria-label={`Open 50-member constellation locator (currently in ${chapters[activeChapterIdx]?.domain})`}
              className="flex h-14 w-14 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[rgba(232,103,42,0.45)] bg-[#12161A] p-1.5"
            >
              <svg viewBox="0 0 44 44" className="h-full w-full" aria-hidden="true">
                {chapters.map((ch, cIdx) => {
                  const y = 5 + cIdx * 6.8;
                  return ch.members.map((m, mIdx) => {
                    const x = 4 + mIdx * 3.5;
                    const isCurrent = m.id === activeGlobalMemberId;
                    const inChapter = cIdx === activeChapterIdx;
                    return (
                      <circle
                        key={m.id}
                        cx={x}
                        cy={y}
                        r={isCurrent ? 1.8 : 1.05}
                        fill={
                          isCurrent
                            ? "#B6F23A"
                            : inChapter
                            ? "#E8672A"
                            : "rgba(243,241,234,0.28)"
                        }
                      />
                    );
                  });
                })}
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* SCENE MODE: Vertical Circuit Spine Short Film */}
      {viewMode === "scene" && (
        <div className="relative">
          {chapters.map((chapter, chapterIdx) => {
            const isNearActive = Math.abs(chapterIdx - activeChapterIdx) <= 1;
            const activeCardIdx = activeCardByChapter[chapterIdx] ?? 0;

            return (
              <section
                key={chapter.domain}
                ref={(el) => {
                  chapterRefs.current[chapterIdx] = el;
                }}
                data-chapter-idx={chapterIdx}
                aria-label={`Chapter ${chapterIdx + 1}: ${chapter.domain}`}
                className="relative overflow-hidden border-b border-[rgba(243,241,234,0.08)]"
              >
                {/* Procedural Division Backdrop */}
                <TeamDivisionBackdrop
                  domain={chapter.domain}
                  active={isNearActive}
                  lowTier={tier === "LOW"}
                  reducedMotion={reducedMotion}
                />

                {/* Left-Edge Glowing Circuit Spine Trace */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 28 360"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute top-0 left-2 z-10 h-full w-6"
                >
                  <path
                    d="M 10 0 L 10 210 L 20 230 L 10 250 L 10 360"
                    fill="none"
                    stroke="rgba(243,241,234,0.12)"
                    strokeWidth="1.5"
                  />
                  <path
                    ref={(el) => {
                      spinePathRefs.current[chapterIdx] = el;
                    }}
                    d="M 10 0 L 10 210 L 20 230 L 10 250 L 10 360"
                    fill="none"
                    stroke="#B6F23A"
                    strokeWidth="2"
                    strokeDasharray="360"
                    strokeDashoffset={reducedMotion ? 0 : 360}
                    style={{ filter: "drop-shadow(0 0 6px rgba(182,242,58,0.8))" }}
                  />
                  <circle
                    cx="20"
                    cy="230"
                    r="4.2"
                    fill={activeChapterIdx === chapterIdx ? "#B6F23A" : "#E8672A"}
                  />
                </svg>

                {/* A. CHAPTER TITLE CARD */}
                <div className="relative z-10 flex min-h-[62svh] flex-col justify-end px-8 pt-12 pb-8 pl-11">
                  <div className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#B6F23A]">
                    {"//"} {String(chapterIdx + 1).padStart(2, "0")} / 06
                  </div>
                  <h2 className="mt-2 font-display text-[clamp(44px,12vw,74px)] font-bold uppercase leading-[0.9] tracking-[-0.03em] text-[#F3F1EA]">
                    {chapter.domain}
                  </h2>
                  <div className="mt-3 flex items-center gap-3 font-mono text-xs text-[#8A9199]">
                    <span className="text-[#E8672A]">{chapter.members.length} MODULES</span>
                    <span>·</span>
                    <span>SWIPE DECK →</span>
                  </div>
                </div>

                {/* B. MODULE HORIZONTAL SCROLL-SNAP DECK */}
                <div
                  role="region"
                  aria-label={`${chapter.domain} members deck`}
                  tabIndex={0}
                  onKeyDown={(e) => handleDeckKeyDown(e, chapterIdx)}
                  ref={(el) => {
                    deckRefs.current[chapterIdx] = el;
                  }}
                  onScroll={() => handleDeckScroll(chapterIdx)}
                  className="bc-team-m-deck relative z-10 pb-14"
                >
                  {chapter.members.map((member, cardIdx) => {
                    const isPlaceholder = isPlaceholderMember(member);
                    const displayName = isPlaceholder ? member.role : member.name;
                    const monogram = getMemberMonogram(member);
                    const tierLabel = getTierDisplayLabel(member.tier);
                    const isActive = activeCardIdx === cardIdx;
                    const isPowered =
                      Boolean(poweredCards[member.id]) ||
                      (chapterIdx === 0 && cardIdx === 0) ||
                      isActive;
                    const isHighlighted = highlightedId === member.id;
                    const skills =
                      member.skills.length > 0
                        ? member.skills.slice(0, 3)
                        : Array.from(new Set([member.branch, member.year, tierLabel]));
                    const fallbackBg =
                      PORTRAIT_BACKDROPS[
                        (chapterIdx + cardIdx) % PORTRAIT_BACKDROPS.length
                      ];
                    const indexStr = `${String(cardIdx + 1).padStart(2, "0")} / ${String(
                      chapter.members.length
                    ).padStart(2, "0")}`;

                    return (
                      <button
                        key={member.id}
                        type="button"
                        data-active={isActive ? "true" : "false"}
                        data-powered={isPowered ? "true" : "false"}
                        onClick={(e) => {
                          triggerCardRef.current = e.currentTarget;
                          setSelectedMember(member);
                        }}
                        aria-label={`${displayName}, ${member.role}, ${cardIdx + 1} of ${chapter.members.length}`}
                        className={`bc-team-m-card group relative flex cursor-pointer flex-col overflow-hidden rounded-xl border bg-[#12161A] text-left ${
                          isHighlighted
                            ? "border-[#B6F23A] ring-2 ring-[#B6F23A]"
                            : "border-[rgba(243,241,234,0.16)]"
                        }`}
                      >
                        {/* Portrait Frame with Scanline & Power-on RGB Split */}
                        <div className="relative h-64 w-full overflow-hidden border-b border-[rgba(243,241,234,0.08)] bg-[#07090B]">
                          {member.photo ? (
                            <Image
                              src={member.photo}
                              alt={displayName}
                              fill
                              priority={chapterIdx === 0 && cardIdx === 0}
                              sizes="(max-width: 767px) 82vw, 360px"
                              className="object-cover"
                            />
                          ) : (
                            <>
                              <Image
                                src={fallbackBg}
                                alt=""
                                fill
                                priority={chapterIdx === 0 && cardIdx === 0}
                                sizes="(max-width: 767px) 82vw, 360px"
                                className="object-cover opacity-35"
                              />
                              <div className="relative z-10 flex h-full w-full items-center justify-center">
                                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-[#E8672A] bg-[#07090B]/90 font-display text-4xl font-bold text-[#F3F1EA]">
                                  {monogram}
                                </div>
                              </div>
                            </>
                          )}

                          {/* 2px RGB Split Glitch Layers */}
                          <div
                            aria-hidden="true"
                            className="bc-team-m-rgb-r absolute inset-0 bg-[#FF4A4A]/25 mix-blend-screen"
                          />
                          <div
                            aria-hidden="true"
                            className="bc-team-m-rgb-c absolute inset-0 bg-[#3AF2D4]/25 mix-blend-screen"
                          />

                          {/* Scan Beam */}
                          <div aria-hidden="true" className="bc-team-m-scan-beam" />

                          {/* Index Badge */}
                          <span className="absolute top-3 right-3 z-20 rounded border border-[rgba(243,241,234,0.16)] bg-[#07090B]/85 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#B6F23A]">
                            {indexStr}
                          </span>
                        </div>

                        {/* Module Identity */}
                        <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                          <div>
                            <div className="font-mono text-[10px] uppercase tracking-wider text-[#FF8A4C]">
                              {member.role}
                            </div>
                            <div className="mt-1 font-display text-2xl font-bold leading-tight tracking-tight text-[#F3F1EA]">
                              {displayName}
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 border-t border-[rgba(243,241,234,0.08)] pt-3">
                            {skills.map((skill, sIdx) => (
                              <span
                                key={`${skill}-${sIdx}`}
                                className="rounded border border-[rgba(243,241,234,0.14)] bg-[#07090B] px-2 py-0.5 font-mono text-[10px] text-[#B7C0BA]"
                              >
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* GRID MODE (2-column compact) */}
      {viewMode === "grid" && (
        <div className="grid grid-cols-2 gap-3 p-4">
          {flatMembers.map((member, idx) => {
            const displayName = isPlaceholderMember(member) ? member.role : member.name;
            const monogram = getMemberMonogram(member);
            return (
              <button
                key={member.id}
                type="button"
                onClick={(e) => {
                  triggerCardRef.current = e.currentTarget;
                  setSelectedMember(member);
                }}
                aria-label={`${displayName}, ${member.role}, ${idx + 1} of ${flatMembers.length}`}
                className="flex min-h-[132px] cursor-pointer flex-col justify-between rounded-xl border border-[rgba(243,241,234,0.14)] bg-[#12161A] p-3.5 text-left"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded border border-[#E8672A]/60 bg-[#07090B] font-mono text-xs font-bold text-[#F3F1EA]">
                    {monogram}
                  </span>
                  <span className="font-mono text-[10px] text-[#B6F23A]">
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="mt-3">
                  <p className="truncate font-display text-base font-bold text-[#F3F1EA]">
                    {displayName}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#8A9199]">
                    {member.team}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* LIST MODE (compact rows) */}
      {viewMode === "list" && (
        <div className="flex flex-col divide-y divide-[rgba(243,241,234,0.08)] px-4 py-2">
          {flatMembers.map((member, idx) => {
            const displayName = isPlaceholderMember(member) ? member.role : member.name;
            return (
              <button
                key={member.id}
                type="button"
                onClick={(e) => {
                  triggerCardRef.current = e.currentTarget;
                  setSelectedMember(member);
                }}
                aria-label={`${displayName}, ${member.role}, ${idx + 1} of ${flatMembers.length}`}
                className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 py-3 text-left"
              >
                <div className="min-w-0">
                  <p className="truncate font-display text-lg font-bold text-[#F3F1EA]">
                    {displayName}
                  </p>
                  <p className="truncate font-mono text-[10px] text-[#8A9199]">
                    {member.role} · {member.team}
                  </p>
                </div>
                <span className="shrink-0 font-mono text-[10px] text-[#B6F23A]">
                  {String(idx + 1).padStart(2, "0")}/50
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Bottom Division Pill Rail */}
      <nav
        aria-label="Division chapter rail"
        className="fixed right-3 bottom-3 left-3 z-40 rounded-2xl border border-[rgba(243,241,234,0.16)] bg-[#07090B]/92 px-2 py-1.5 pb-[calc(6px+env(safe-area-inset-bottom,0px))] backdrop-blur-md shadow-[0_12px_40px_rgba(0,0,0,0.75)]"
      >
        <div className="grid grid-cols-6 gap-1">
          {chapters.map((ch, idx) => {
            const Icon = DIVISION_ICONS[ch.domain];
            const active = activeChapterIdx === idx;
            return (
              <button
                key={ch.domain}
                type="button"
                onClick={() => jumpToChapter(idx)}
                aria-label={`Jump to ${ch.domain} (${ch.members.length} members)`}
                className={`flex min-h-[44px] cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl px-1 font-mono text-[9px] transition-colors ${
                  active
                    ? "bg-[#E8672A]/20 text-[#FF8A4C]"
                    : "text-[#8A9199]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="truncate">{ch.short}</span>
                <span
                  aria-hidden="true"
                  className={`h-[2px] w-5 rounded-full ${
                    active ? "bg-[#B6F23A]" : "bg-transparent"
                  }`}
                />
              </button>
            );
          })}
        </div>
      </nav>

      {/* Full-Screen 50-Node Constellation Map Dialog */}
      {mapOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="All 50 members constellation map"
          className="fixed inset-0 z-[105] flex flex-col overflow-y-auto bg-[#07090B]/96 p-5 pb-10 backdrop-blur-md"
        >
          <div className="flex items-center justify-between border-b border-[rgba(243,241,234,0.1)] pb-3">
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-[#B6F23A]">
              CONSTELLATION // 50 MODULES
            </span>
            <button
              type="button"
              onClick={() => setMapOpen(false)}
              aria-label="Close constellation map"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[rgba(243,241,234,0.16)] bg-[#12161A] text-[#F3F1EA]"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-5 flex flex-col gap-6">
            {chapters.map((ch) => (
              <div key={ch.domain}>
                <div className="mb-2 flex items-center justify-between font-mono text-[11px]">
                  <span className="text-[#F3F1EA]">{ch.domain}</span>
                  <span className="text-[#8A9199]">{ch.members.length}</span>
                </div>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {ch.members.map((m) => {
                    const active = m.id === activeGlobalMemberId;
                    const mono = getMemberMonogram(m);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => jumpToMember(m)}
                        aria-label={`Jump to ${isPlaceholderMember(m) ? m.role : m.name}`}
                        className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border font-mono text-xs font-bold ${
                          active
                            ? "border-[#B6F23A] bg-[#B6F23A]/15 text-[#B6F23A]"
                            : "border-[rgba(243,241,234,0.14)] bg-[#12161A] text-[#F3F1EA]"
                        }`}
                      >
                        {mono}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Bottom Sheet */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search team members"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
          className="fixed inset-0 z-[105] flex items-end bg-[#07090B]/85 backdrop-blur-sm"
        >
          <div className="flex max-h-[82svh] w-full flex-col rounded-t-2xl border-t border-x border-[rgba(243,241,234,0.16)] bg-[#12161A] p-4 pb-[calc(20px+env(safe-area-inset-bottom,0px))]">
            <div className="flex items-center gap-2 border-b border-[rgba(243,241,234,0.1)] pb-3">
              <Search className="h-4 w-4 text-[#B6F23A]" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, role, division, skill..."
                aria-label="Filter team members"
                className="min-h-[44px] flex-1 bg-transparent font-mono text-sm text-[#F3F1EA] placeholder:text-[#8A9199] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[rgba(243,241,234,0.16)] bg-[#07090B] text-[#F3F1EA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-2 flex-1 divide-y divide-[rgba(243,241,234,0.08)] overflow-y-auto">
              {searchResults.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => jumpToMember(m)}
                  className="flex min-h-[52px] w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left"
                >
                  <div className="min-w-0">
                    <p className="truncate font-display text-lg font-bold text-[#F3F1EA]">
                      {isPlaceholderMember(m) ? m.role : m.name}
                    </p>
                    <p className="truncate font-mono text-[10px] text-[#8A9199]">
                      {m.role} · {m.team}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-[10px] text-[#B6F23A]">
                    JUMP →
                  </span>
                </button>
              ))}
              {searchResults.length === 0 && (
                <p className="py-8 text-center font-mono text-xs text-[#8A9199]">
                  No matching team modules.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Dossier Bottom Sheet */}
      <TeamDossierSheet
        member={selectedMember}
        indexLabel={
          activeMemberIndex >= 0
            ? `${String(activeMemberIndex + 1).padStart(2, "0")} / ${flatMembers.length}`
            : "01 / 50"
        }
        onClose={() => {
          setSelectedMember(null);
          triggerCardRef.current?.focus();
        }}
        onPrev={() => {
          if (activeMemberIndex < 0) return;
          const prev =
            flatMembers[(activeMemberIndex - 1 + flatMembers.length) % flatMembers.length];
          setSelectedMember(prev);
        }}
        onNext={() => {
          if (activeMemberIndex < 0) return;
          const next = flatMembers[(activeMemberIndex + 1) % flatMembers.length];
          setSelectedMember(next);
        }}
      />
    </div>
  );
}
