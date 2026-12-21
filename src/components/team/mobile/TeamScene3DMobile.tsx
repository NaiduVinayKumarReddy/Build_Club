"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { motion, type PanInfo } from "motion/react";
import {
  ArrowLeft,
  ArrowRight,
  Mail,
  RotateCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { useAutoplayWithTouchPause } from "@/hooks/useAutoplayWithTouchPause";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { useTheme } from "@/components/theme/ThemeProvider";
import {
  getMemberMonogram,
  isPlaceholderMember,
  type MeshTeamMember,
} from "../mesh/team-mesh-types";

function getSimpleRoleLevel(tier: MeshTeamMember["tier"]): string {
  switch (tier) {
    case "faculty":
      return "Mentor";
    case "lead":
    case "domain-lead":
      return "Lead";
    case "builder":
    case "ops":
      return "Member";
  }
}
import "./bc-team-m.css";

const CARD_BACKDROPS = [
  "/images/workshop/pcb-trace-seamless.webp",
  "/images/workshop/backdrop-iot-desk-640.webp",
  "/images/workshop/backdrop-robot-servo-640.webp",
  "/images/workshop/backdrop-cnc-printer-640.webp",
  "/images/workshop/backdrop-drone-pcb-640.webp",
] as const;

interface TeamScene3DMobileProps {
  members: MeshTeamMember[];
}

export function TeamScene3DMobile({ members }: TeamScene3DMobileProps) {
  const reducedMotion = useReducedMotion();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme !== "dark";
  const sectionRef = useRef<HTMLElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [flippedId, setFlippedId] = useState<string | null>(null);
  const [scanNonce, setScanNonce] = useState(0);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const total = members.length;

  const { pauseNow, scheduleResume, pauseBriefly, interactionProps } =
    useAutoplayWithTouchPause(4000, {
      itemCount: total,
      containerRef: sectionRef,
      resumeDelayMs: 2500,
      pausedExternal: Boolean(flippedId) || searchOpen,
      onAdvance: () => {
        setActiveIndex((prev) => (prev + 1) % total);
        setScanNonce((n) => n + 1);
      },
    });

  const goToIndex = useCallback(
    (next: number) => {
      if (total === 0) return;
      const wrapped = ((next % total) + total) % total;
      setActiveIndex(wrapped);
      setFlippedId(null);
      setScanNonce((n) => n + 1);
    },
    [total]
  );

  // DeviceOrientation holographic sheen listener (with touch fallback)
  useEffect(() => {
    if (reducedMotion) return;
    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      const x = Math.max(-1, Math.min(1, e.gamma / 28));
      const y = Math.max(-1, Math.min(1, (e.beta - 45) / 28));
      setTilt({ x, y });
    };
    window.addEventListener("deviceorientation", onOrient, { passive: true });
    return () => window.removeEventListener("deviceorientation", onOrient);
  }, [reducedMotion]);

  // Focus & Escape handling for Search Dialog
  useEffect(() => {
    if (!searchOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => searchInputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [searchOpen]);

  const onStageKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      pauseBriefly();
      goToIndex(activeIndex + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      pauseBriefly();
      goToIndex(activeIndex - 1);
    }
  };

  const onStagePanEnd = (_: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    scheduleResume();
    const dx = info.offset.x;
    const vx = info.velocity.x;
    if (Math.abs(dx) < 32 && Math.abs(vx) < 220) return;
    const steps = Math.abs(vx) > 900 ? 2 : 1;
    if (dx < 0 || vx < -220) {
      goToIndex(activeIndex + steps);
    } else {
      goToIndex(activeIndex - steps);
    }
  };

  const onTouchParallaxMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (reducedMotion || !e.touches[0]) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.touches[0].clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = ((e.touches[0].clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
    setTilt({ x: Math.max(-1, Math.min(1, nx)), y: Math.max(-1, Math.min(1, ny)) });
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

  const activeMember = members[activeIndex];
  const progressPct = total > 0 ? ((activeIndex + 1) / total) * 100 : 0;

  if (!activeMember) return null;

  const visibleSlots = [-2, -1, 0, 1, 2];

  return (
    <section
      ref={sectionRef}
      aria-label="Meet the Team"
      className="bc-team-m relative flex min-h-[calc(100svh-64px)] flex-col justify-between overflow-hidden bg-[#07090B] px-4 pt-3 pb-[calc(22px+env(safe-area-inset-bottom,0px))]"
    >
      {/* Multi-Layer Workshop Depth Parallax Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute -inset-8 opacity-30 transition-transform duration-700 ease-out"
          style={{
            backgroundImage: isLight
              ? "url('/images/light/workshop/pcb-trace-seamless.webp')"
              : "url('/images/dark/workshop/pcb-trace-seamless.webp')",
            backgroundSize: "420px 420px",
            transform: reducedMotion
              ? undefined
              : `translate3d(${(-tilt.x * 10 - (activeIndex % 5) * 4).toFixed(1)}px, ${(-tilt.y * 8).toFixed(1)}px, 0)`,
          }}
        />
        <div
          className="absolute -top-6 -right-12 h-[65%] w-[88%] opacity-25 transition-transform duration-700 ease-out dark:opacity-30"
          style={{
            transform: reducedMotion
              ? undefined
              : `translate3d(${(tilt.x * 16).toFixed(1)}px, ${(tilt.y * 12).toFixed(1)}px, 0)`,
          }}
        >
          <Image
            src={
              isLight
                ? "/images/light/workshop/robotic-arm-silhouette-640.webp"
                : "/images/dark/workshop/robotic-arm-silhouette-640.webp"
            }
            alt=""
            fill
            sizes="100vw"
            className="object-contain object-right-top"
          />
        </div>
        {!reducedMotion && (
          <div className="bc-team-m-dust absolute -inset-6 opacity-35 mix-blend-multiply dark:opacity-45 dark:mix-blend-screen">
            <Image
              src={
                isLight
                  ? "/images/light/workshop/dust-embers-layer-512.webp"
                  : "/images/dark/workshop/dust-embers-layer-512.webp"
              }
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
            />
          </div>
        )}
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(224,101,47,0.1)_0%,rgba(244,241,234,0.82)_58%,#F4F1EA_98%)] dark:bg-[radial-gradient(circle_at_50%_48%,rgba(232,103,42,0.14)_0%,rgba(11,15,14,0.78)_58%,#07090B_98%)]"
        />
      </div>

      {/* Top Header, Simple Counter & Search Trigger (zero Play/Pause buttons) */}
      <div className="relative z-20 flex flex-col gap-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block font-mono text-xs font-semibold uppercase tracking-[0.12em] text-accent-secondary dark:text-[#B6F23A]">
              Meet the Team · {activeIndex + 1} of {total}
            </span>
            <p className="truncate font-mono text-xs text-text-secondary dark:text-[#B7C0BA]">
              {activeMember.team}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            aria-label="Search team members"
            className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-lg border border-accent/45 bg-surface/92 px-3.5 font-mono text-xs font-semibold text-text-primary shadow-[0_8px_20px_-10px_rgba(224,101,47,0.28)] dark:border-[rgba(232,103,42,0.45)] dark:bg-[#12161A]/90 dark:text-[#F3F1EA]"
          >
            <Search className="h-4 w-4 text-accent-secondary dark:text-[#B6F23A]" aria-hidden="true" />
            <span>Search</span>
          </button>
        </div>

        {/* Slim Top Progress Rail */}
        <div
          aria-label="Carousel progress"
          className="h-[3px] w-full overflow-hidden rounded-full bg-[rgba(18,21,19,0.1)] dark:bg-[rgba(243,241,234,0.1)]"
        >
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#E0652F] via-[#FF8A4C] to-[#526C00] transition-[width] duration-500 ease-out dark:to-[#B6F23A]"
            style={{ width: `${progressPct.toFixed(1)}%` }}
          />
        </div>
      </div>

      {/* 3D Perspective Coverflow / Stacked-Deck Stage */}
      <div
        role="region"
        aria-label="Team Showcase"
        tabIndex={0}
        onKeyDown={onStageKeyDown}
        {...interactionProps}
        onTouchStart={() => pauseNow()}
        onTouchMove={onTouchParallaxMove}
        className="relative z-10 my-3 flex flex-1 items-center justify-center focus:outline-none"
        style={{ perspective: "1000px" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-1/2 h-16 w-[84%] max-w-[340px] -translate-x-1/2 rounded-full opacity-75 blur-xl"
          style={{
            background:
              "radial-gradient(ellipse at center, rgba(232,103,42,0.42) 0%, rgba(182,242,58,0.14) 45%, transparent 75%)",
          }}
        />

        <motion.div
          onPanStart={() => pauseNow()}
          onPanEnd={onStagePanEnd}
          className="relative flex h-[438px] w-full max-w-[340px] touch-pan-y items-center justify-center sm:h-[460px] sm:max-w-[370px]"
          style={{ transformStyle: "preserve-3d" }}
        >
          {visibleSlots.map((slotOffset) => {
            const idx = ((activeIndex + slotOffset) % total + total) % total;
            const member = members[idx];
            if (!member) return null;

            const isActive = slotOffset === 0;
            const isFlipped = isActive && flippedId === member.id;
            const isPlaceholder = isPlaceholderMember(member);
            const displayName = isPlaceholder ? member.role : member.name;
            const monogram = getMemberMonogram(member);
            const tierLabel = getSimpleRoleLevel(member.tier);
            const skills =
              member.skills.length > 0
                ? member.skills
                : Array.from(new Set([member.branch, member.year, tierLabel]));
            const backdropSrc = CARD_BACKDROPS[idx % CARD_BACKDROPS.length];

            const translateX = slotOffset * 68;
            const translateZ = isActive ? 36 : -Math.abs(slotOffset) * 110;
            const rotateY = slotOffset * -24;
            const scale = isActive ? 1 : Math.max(0.76, 1 - Math.abs(slotOffset) * 0.12);
            const opacity = isActive ? 1 : Math.abs(slotOffset) === 1 ? 0.68 : 0.28;
            const blurPx = isActive ? 0 : Math.abs(slotOffset) === 1 ? 1.5 : 3;

            return (
              <motion.div
                key={`${member.id}-slot-${slotOffset}`}
                initial={false}
                animate={{
                  x: translateX,
                  z: translateZ,
                  rotateY: rotateY + (isActive ? tilt.x * 4 : 0),
                  rotateX: isActive ? -tilt.y * 3 : 0,
                  scale,
                  opacity,
                }}
                transition={
                  reducedMotion
                    ? { duration: 0.15 }
                    : { type: "spring", stiffness: 260, damping: 26, mass: 0.85 }
                }
                style={{
                  position: "absolute",
                  inset: 0,
                  zIndex: 30 - Math.abs(slotOffset) * 5,
                  filter: reducedMotion || blurPx === 0 ? "none" : `blur(${blurPx}px)`,
                  transformStyle: "preserve-3d",
                  pointerEvents: Math.abs(slotOffset) <= 1 ? "auto" : "none",
                }}
                onClick={() => {
                  pauseBriefly();
                  if (!isActive) {
                    goToIndex(activeIndex + slotOffset);
                  } else {
                    setFlippedId((curr) => (curr === member.id ? null : member.id));
                  }
                }}
                role="button"
                tabIndex={isActive ? 0 : -1}
                aria-label={`${displayName}, ${member.role}, ${member.team}. ${
                  isActive ? "Tap for skills and details." : "Tap to focus."
                }`}
                onKeyDown={(e) => {
                  if (isActive && (e.key === "Enter" || e.key === " ")) {
                    e.preventDefault();
                    pauseBriefly();
                    setFlippedId((curr) => (curr === member.id ? null : member.id));
                  }
                }}
                className="cursor-pointer select-none focus:outline-none"
              >
                <motion.div
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={
                    reducedMotion
                      ? { duration: 0.12 }
                      : { type: "spring", stiffness: 230, damping: 24 }
                  }
                  className="relative h-full w-full"
                  style={{ transformStyle: "preserve-3d" }}
                >
                  {/* FRONT FACE */}
                  <div
                    className={`bc-team-m-card-face absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border bg-surface dark:bg-[#11161A] ${
                      isActive
                        ? "border-accent shadow-[0_22px_48px_-14px_rgba(224,101,47,0.34)] dark:border-[#E8672A]/85 dark:shadow-[0_24px_56px_-14px_rgba(232,103,42,0.48)]"
                        : "border-border dark:border-[rgba(243,241,234,0.14)]"
                    }`}
                    style={{ backfaceVisibility: "hidden" }}
                  >
                    {isActive && !reducedMotion && (
                      <div
                        key={`scan-${member.id}-${scanNonce}`}
                        aria-hidden="true"
                        className="bc-team-m-scan-beam z-30"
                      />
                    )}
                    <span aria-hidden="true" className="bc-team-m-bracket bc-team-m-bracket-tl" />
                    <span aria-hidden="true" className="bc-team-m-bracket bc-team-m-bracket-tr" />
                    <span aria-hidden="true" className="bc-team-m-bracket bc-team-m-bracket-bl" />
                    <span aria-hidden="true" className="bc-team-m-bracket bc-team-m-bracket-br" />

                    {isActive && !reducedMotion && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 z-20 opacity-45 mix-blend-screen transition-opacity"
                        style={{
                          background: `radial-gradient(240px circle at ${(50 + tilt.x * 38).toFixed(
                            1
                          )}% ${(42 + tilt.y * 34).toFixed(
                            1
                          )}%, rgba(255,138,76,0.28), rgba(182,242,58,0.12) 45%, transparent 72%)`,
                        }}
                      />
                    )}

                    {/* Clean Top Header */}
                    <div className="relative z-10 flex items-center justify-between gap-2 border-b border-border bg-surface/92 px-4 py-2.5 font-mono text-xs dark:border-[rgba(243,241,234,0.1)] dark:bg-[#0B0F0E]/85">
                      <span className="truncate font-semibold text-accent-secondary dark:text-[#B6F23A]">
                        {member.team}
                      </span>
                      <span className="shrink-0 text-text-secondary dark:text-[#B7C0BA]">
                        {tierLabel}
                      </span>
                    </div>

                    {/* Portrait / Avatar */}
                    <div className="relative flex-1 overflow-hidden bg-surface-secondary dark:bg-[#07090B]">
                      {member.photo ? (
                        <Image
                          src={member.photo}
                          alt={displayName}
                          fill
                          priority={isActive}
                          sizes="360px"
                          className="object-cover"
                        />
                      ) : (
                        <>
                          <Image
                            src={backdropSrc}
                            alt=""
                            fill
                            sizes="360px"
                            className="object-cover opacity-45"
                          />
                          <div className="relative z-10 flex h-full w-full items-center justify-center">
                            <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-accent bg-surface/92 font-display text-4xl font-bold text-text-primary shadow-[0_14px_30px_-8px_rgba(224,101,47,0.3)] dark:bg-[#07090B]/90 dark:text-[#F3F1EA] dark:shadow-[0_0_32px_rgba(232,103,42,0.4)]">
                              {monogram}
                            </div>
                          </div>
                        </>
                      )}
                      <div
                        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_38%,rgba(251,249,244,0.92)_100%)] dark:bg-[linear-gradient(180deg,transparent_38%,rgba(7,9,11,0.92)_100%)]"
                      />
                    </div>

                    {/* Identity Footer */}
                    <div className="relative z-10 flex flex-col gap-2 bg-surface px-4 py-3.5 dark:bg-[#11161A]">
                      <div>
                        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text dark:text-[#FF8A4C]">
                          {member.role}
                        </p>
                        <h3 className="mt-0.5 truncate font-display text-2xl font-bold tracking-tight text-text-primary dark:text-[#F3F1EA]">
                          {displayName}
                        </h3>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-2 font-mono text-xs text-text-secondary dark:border-[rgba(243,241,234,0.08)] dark:text-[#B7C0BA]">
                        <span>
                          {member.branch} · {member.year}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-accent-secondary dark:text-[#B6F23A]">
                          <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                          Tap for details
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* BACK FACE */}
                  <div
                    className="bc-team-m-card-face absolute inset-0 flex flex-col justify-between overflow-hidden rounded-2xl border border-accent-secondary/65 bg-surface p-5 shadow-[0_22px_48px_-14px_rgba(80,40,10,0.2)] dark:border-[#B6F23A]/65 dark:bg-[#0D1215] dark:shadow-[0_24px_56px_-14px_rgba(182,242,58,0.22)]"
                    style={{
                      backfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <div>
                      <div className="flex items-center justify-between border-b border-border pb-2.5 font-mono text-xs dark:border-[rgba(243,241,234,0.1)]">
                        <span className="font-semibold text-accent-secondary dark:text-[#B6F23A]">
                          Member Profile
                        </span>
                        <span className="inline-flex items-center gap-1 text-text-secondary dark:text-[#B7C0BA]">
                          <Sparkles className="h-3.5 w-3.5 text-accent-text dark:text-[#FF8A4C]" aria-hidden="true" />
                          {member.team}
                        </span>
                      </div>

                      <p className="mt-3 font-mono text-xs font-semibold uppercase tracking-wider text-accent-text dark:text-[#FF8A4C]">
                        {member.role}
                      </p>
                      <h3 className="mt-1 font-display text-2xl font-bold text-text-primary dark:text-[#F3F1EA]">
                        {displayName}
                      </h3>
                      <p className="mt-1 font-mono text-xs text-text-muted dark:text-[#B7C0BA]">
                        {member.branch} · {member.year} · {tierLabel}
                      </p>

                      <p className="mt-3 text-sm leading-relaxed text-text-secondary dark:text-[#B7C0BA]">
                        {member.bio ||
                          `Builds projects with the ${member.team} group at BUILD CLUB.`}
                      </p>

                      <div className="mt-4">
                        <span className="block font-mono text-xs uppercase tracking-wider text-text-muted dark:text-[#B7C0BA]">
                          Skills
                        </span>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {skills.map((skill, sIdx) => (
                            <span
                              key={`${skill}-${sIdx}`}
                              className="rounded border border-border bg-surface-secondary px-2.5 py-1 font-mono text-xs text-text-primary dark:border-[rgba(243,241,234,0.16)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
                            >
                              {skill}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-border pt-3 dark:border-[rgba(243,241,234,0.1)]">
                      <div className="flex items-center gap-2">
                        {member.links.email && (
                          <a
                            href={`mailto:${member.links.email}`}
                            onClick={(e) => e.stopPropagation()}
                            aria-label={`Email ${displayName}`}
                            className="inline-flex h-10 w-10 items-center justify-center rounded border border-border bg-surface-secondary text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
                          >
                            <Mail className="h-4 w-4" aria-hidden="true" />
                          </a>
                        )}
                        {member.links.github && (
                          <a
                            href={member.links.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex h-10 items-center rounded border border-border bg-surface-secondary px-3 font-mono text-xs text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
                          >
                            GitHub
                          </a>
                        )}
                      </div>

                      <span className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-accent-secondary dark:text-[#B6F23A]">
                        <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                        Back
                      </span>
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            );
          })}
        </motion.div>
      </div>

      {/* Accessible Carousel Controls */}
      <div className="relative z-20 mx-auto flex w-full max-w-[360px] items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => {
            pauseBriefly();
            goToIndex(activeIndex - 1);
          }}
          aria-label="Previous team member"
          className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface/92 px-3.5 font-mono text-xs text-text-primary shadow-sm dark:border-[rgba(243,241,234,0.16)] dark:bg-[#12161A]/90 dark:text-[#F3F1EA]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Prev</span>
        </button>

        <span className="text-center font-mono text-xs text-text-secondary dark:text-[#B7C0BA]">
          Swipe to see more
        </span>

        <button
          type="button"
          onClick={() => {
            pauseBriefly();
            goToIndex(activeIndex + 1);
          }}
          aria-label="Next team member"
          className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-surface/92 px-3.5 font-mono text-xs text-text-primary shadow-sm dark:border-[rgba(243,241,234,0.16)] dark:bg-[#12161A]/90 dark:text-[#F3F1EA]"
        >
          <span>Next</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Search Overlay */}
      {searchOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Search team members"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
          className="fixed inset-0 z-[120] flex items-start justify-center bg-[#121513]/72 p-4 pt-16 pb-[calc(64px+env(safe-area-inset-bottom,0px))] backdrop-blur-md dark:bg-[#07090B]/88"
        >
          <div className="hud-corners flex max-h-full w-full max-w-md flex-col overflow-hidden rounded-xl border border-accent/45 bg-surface shadow-[0_24px_64px_rgba(80,40,10,0.22)] dark:border-[rgba(232,103,42,0.5)] dark:bg-[#0E1317] dark:shadow-[0_24px_64px_rgba(0,0,0,0.85)]">
            <div className="flex items-center justify-between border-b border-border bg-surface-secondary px-4 py-2.5 font-mono text-xs dark:border-[rgba(243,241,234,0.1)] dark:bg-[#07090B]/80">
              <span className="font-semibold text-accent-secondary dark:text-[#B6F23A]">Search Team ({searchResults.length})</span>
              <span className="text-text-secondary dark:text-[#B7C0BA]">Tap outside or press Esc</span>
            </div>

            <div className="flex items-center gap-2.5 border-b border-border px-4 py-2.5 dark:border-[rgba(243,241,234,0.1)]">
              <Search className="h-4 w-4 shrink-0 text-accent-secondary dark:text-[#B6F23A]" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name, role, or skill..."
                aria-label="Filter team members"
                className="min-h-[42px] min-w-0 flex-1 bg-transparent font-mono text-sm text-text-primary placeholder:text-text-muted focus:outline-none dark:text-[#F3F1EA]"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-primary dark:border-[rgba(243,241,234,0.16)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 divide-y divide-border overflow-y-auto px-4 pb-[calc(64px+env(safe-area-inset-bottom,0px))] dark:divide-[rgba(243,241,234,0.08)]">
              {searchResults.map((m) => {
                const targetIdx = members.findIndex((item) => item.id === m.id);
                const label = isPlaceholderMember(m) ? m.role : m.name;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      if (targetIdx >= 0) {
                        pauseBriefly();
                        goToIndex(targetIdx);
                      }
                      setSearchOpen(false);
                    }}
                    className="flex min-h-[56px] w-full cursor-pointer items-center justify-between gap-4 px-1 py-3 text-left transition-colors hover:bg-surface-secondary dark:hover:bg-[#172221]/60"
                  >
                    <div className="min-w-0 flex-1 pl-1">
                      <p className="truncate font-display text-base font-bold text-text-primary dark:text-[#F3F1EA]">
                        {label}
                      </p>
                      <p className="truncate font-mono text-xs text-text-secondary dark:text-[#B7C0BA]">
                        {m.role} · {m.team}
                      </p>
                    </div>
                    <span className="shrink-0 pr-1 font-mono text-xs font-semibold text-accent-secondary dark:text-[#B6F23A]">
                      View →
                    </span>
                  </button>
                );
              })}
              {searchResults.length === 0 && (
                <p className="py-10 text-center font-mono text-xs text-text-muted dark:text-[#B7C0BA]">
                  No team members match that search.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
