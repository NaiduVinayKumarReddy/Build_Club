"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { Search, X } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { LineMaskReveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Magnetic } from "@/components/ui/Magnetic";
import { PickAndPlaceIntro } from "./PickAndPlaceIntro";
import { TeamBoardView } from "./TeamBoardView";
import { TeamListView } from "./TeamListView";
import { TeamMobileBusView } from "./TeamMobileBusView";
import { TeamDatasheetPanel } from "./TeamDatasheetPanel";
import {
  getMemberMonogram,
  TEAM_DOMAINS,
  type MeshNetworkData,
  type MeshTeamMember,
  type TeamDomain,
} from "./team-mesh-types";
import "./team-mesh.css";

type ViewMode = "mesh" | "board" | "list";
const VIEW_STORAGE_KEY = "buildclub-team-view";

const MeshNetworkCanvas = dynamic(
  () => import("./MeshNetworkCanvas").then((m) => m.MeshNetworkCanvas),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex w-full items-center justify-center rounded-xl border border-border bg-surface-secondary font-mono text-xs uppercase tracking-widest text-titanium"
        style={{ height: "clamp(620px, 86vh, 980px)" }}
      >
        Initializing network mesh...
      </div>
    ),
  }
);

function subscribeViewport(cb: () => void) {
  window.addEventListener("resize", cb);
  return () => window.removeEventListener("resize", cb);
}

function getIsMobileViewport() {
  return window.innerWidth < 768;
}

interface TeamMeshSectionProps {
  members: MeshTeamMember[];
  network: MeshNetworkData;
}

export function TeamMeshSection({ members, network }: TeamMeshSectionProps) {
  const { reduceEffects } = useCinematic();
  const isMobile = useSyncExternalStore(
    subscribeViewport,
    getIsMobileViewport,
    () => false
  );

  const [view, setView] = useState<ViewMode>("mesh");
  const [selectedTeams, setSelectedTeams] = useState<TeamDomain[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [introDone, setIntroDone] = useState(false);
  const [activeMember, setActiveMember] = useState<MeshTeamMember | null>(null);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  // Sync ?view= and ?member= after hydration + remember view choice
  useEffect(() => {
    if (typeof window === "undefined") return;
    const rafId = requestAnimationFrame(() => {
      const params = new URLSearchParams(window.location.search);
      const urlView = params.get("view");
      if (urlView === "mesh" || urlView === "board" || urlView === "list") {
        setView(urlView);
      } else {
        const saved = window.localStorage.getItem(VIEW_STORAGE_KEY);
        if (saved === "mesh" || saved === "board" || saved === "list") {
          setView(saved);
        }
      }
      const slug = params.get("member");
      if (slug) {
        const found = members.find((m) => m.slug === slug);
        if (found) setActiveMember(found);
      }
    });
    return () => cancelAnimationFrame(rafId);
  }, [members]);

  const updateUrlParam = useCallback((key: string, value: string | null) => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (value) {
      url.searchParams.set(key, value);
    } else {
      url.searchParams.delete(key);
    }
    window.history.replaceState({}, "", url.toString());
  }, []);

  const handleViewChange = (next: ViewMode) => {
    setView(next);
    if (typeof window !== "undefined") {
      window.localStorage.setItem(VIEW_STORAGE_KEY, next);
    }
    updateUrlParam("view", next);
  };

  const openMember = useCallback(
    (member: MeshTeamMember, triggerEl?: HTMLElement | null) => {
      if (triggerEl) lastTriggerRef.current = triggerEl;
      setActiveMember(member);
      updateUrlParam("member", member.slug);
    },
    [updateUrlParam]
  );

  const closeMember = useCallback(() => {
    setActiveMember(null);
    updateUrlParam("member", null);
    lastTriggerRef.current?.focus();
  }, [updateUrlParam]);

  const years = useMemo(() => {
    const unique = Array.from(new Set(members.map((m) => m.year)));
    return ["all", ...unique];
  }, [members]);

  const teamCounts = useMemo(() => {
    const counts = new Map<TeamDomain, number>();
    TEAM_DOMAINS.forEach((d) => counts.set(d, 0));
    members.forEach((m) => {
      counts.set(m.team, (counts.get(m.team) ?? 0) + 1);
    });
    return counts;
  }, [members]);

  const filteredMembers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return members.filter((m) => {
      if (selectedTeams.length > 0 && !selectedTeams.includes(m.team)) {
        return false;
      }
      if (selectedYear !== "all" && m.year !== selectedYear) {
        return false;
      }
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.role.toLowerCase().includes(q) ||
        m.team.toLowerCase().includes(q) ||
        m.skills.some((s) => s.toLowerCase().includes(q))
      );
    });
  }, [members, selectedTeams, selectedYear, searchQuery]);

  const matchedIds = useMemo(
    () => new Set(filteredMembers.map((m) => m.id)),
    [filteredMembers]
  );

  const hasActiveFilter =
    selectedTeams.length > 0 || selectedYear !== "all" || searchQuery.trim().length > 0;

  const resetFilters = () => {
    setSelectedTeams([]);
    setSelectedYear("all");
    setSearchQuery("");
  };

  const toggleTeam = (domain: TeamDomain) => {
    setSelectedTeams((prev) =>
      prev.includes(domain) ? prev.filter((t) => t !== domain) : [...prev, domain]
    );
  };

  const stepMember = useCallback(
    (delta: number) => {
      const pool = filteredMembers.length > 0 ? filteredMembers : members;
      if (!activeMember || pool.length === 0) return;
      const idx = pool.findIndex((m) => m.id === activeMember.id);
      const safeIdx = idx === -1 ? 0 : idx;
      const next = pool[(safeIdx + delta + pool.length) % pool.length];
      setActiveMember(next);
      updateUrlParam("member", next.slug);
    },
    [activeMember, filteredMembers, members, updateUrlParam]
  );

  return (
    <section id="team-mesh" aria-label="All 50 members network" className="flex flex-col gap-6 pt-4">
      {/* Section Heading directly below untouched carousel */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-t border-border pt-8">
        <div>
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-accent-secondary">
            Team Directory · {members.length} Members
          </span>
          <LineMaskReveal>
            <h2 className="mt-1 font-display text-[clamp(28px,4vw,48px)] font-bold tracking-tight text-soft-white">
              The people behind the builds.
            </h2>
          </LineMaskReveal>
        </div>
        <span className="font-mono text-xs text-titanium tabular-nums">
          {members.length} members
        </span>
      </div>

      {/* Sticky Compact Controls Bar */}
      <div className="z-30 flex flex-col gap-2.5 rounded-xl border border-border bg-surface/95 p-3 shadow-lg backdrop-blur-xs md:sticky md:top-16 lg:top-[72px] lg:p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* View Toggle: MESH | BOARD | LIST */}
          <div
            role="tablist"
            aria-label="Team view mode"
            className="relative inline-grid grid-cols-3 rounded-lg border border-border bg-surface-secondary p-1"
          >
            {(["mesh", "board", "list"] as ViewMode[]).map((mode) => {
              const active = view === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => handleViewChange(mode)}
                  className={`relative z-10 min-h-[36px] rounded px-3.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer ${
                    active ? "text-on-accent" : "text-titanium hover:text-soft-white"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mesh-view-pill"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute inset-0 -z-10 rounded bg-accent"
                    />
                  )}
                  {mode.toUpperCase()}
                </button>
              );
            })}
          </div>

          {/* Search + Year + Reset */}
          <div className="flex flex-1 flex-wrap items-center justify-end gap-2.5">
            <div className="relative min-w-[200px] flex-1 sm:max-w-xs">
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search name, role, or skill..."
                aria-label="Search team members"
                className="w-full rounded-lg border border-border bg-surface-secondary py-2 pr-8 pl-9 font-mono text-xs text-soft-white placeholder:text-text-muted focus:border-accent-secondary focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2.5 -translate-y-1/2 text-text-muted hover:text-soft-white cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <select
              aria-label="Filter by year"
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="min-h-[36px] rounded-lg border border-border bg-surface-secondary px-3 py-1.5 font-mono text-xs text-soft-white focus:border-accent-secondary focus:outline-none"
            >
              {years.map((yr) => (
                <option key={yr} value={yr}>
                  {yr === "all" ? "All Years" : yr}
                </option>
              ))}
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="font-mono text-xs text-accent-secondary underline-offset-4 hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Multi-select Team Chips */}
        <div className="mesh-chip-scroll flex items-center gap-2 overflow-x-auto pb-0.5">
          {TEAM_DOMAINS.map((domain) => {
            const active = selectedTeams.includes(domain);
            const count = teamCounts.get(domain) ?? 0;
            return (
              <button
                key={domain}
                type="button"
                aria-pressed={active}
                onClick={() => toggleTeam(domain)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 font-mono text-[11px] transition-colors cursor-pointer ${
                  active
                    ? "border-accent-secondary bg-accent-secondary/15 text-accent-secondary"
                    : "border-border bg-surface-secondary/80 text-titanium hover:border-border-strong hover:text-soft-white"
                }`}
              >
                <span>{domain}</span>
                <span className="opacity-70 tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        {/* Accessible Live Filter Count Announcement */}
        <div aria-live="polite" className="sr-only">
          {filteredMembers.length} {filteredMembers.length === 1 ? "member" : "members"} shown
        </div>
      </div>

      {/* Reduced-motion static grid fallback */}
      {reduceEffects ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {filteredMembers.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={(e) => openMember(m, e.currentTarget)}
              className="flex items-center gap-3 rounded-lg border border-border bg-surface p-3.5 text-left hover:border-accent cursor-pointer"
            >
              <span className="mesh-chip-frame h-10 w-10 shrink-0 rounded font-mono text-xs font-bold text-soft-white">
                {getMemberMonogram(m)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-soft-white">
                  {m.name}
                </p>
                <p className="truncate text-xs text-accent-secondary">{m.role}</p>
                <p className="truncate font-mono text-[10px] text-text-muted">{m.team}</p>
              </div>
            </button>
          ))}
        </div>
      ) : (
        <>
          {/* Pick-and-Place Intro (plays inside mesh section once per visit before live mesh) */}
          {view === "mesh" && !introDone ? (
            <PickAndPlaceIntro
              members={members}
              network={network}
              onComplete={() => setIntroDone(true)}
            />
          ) : view === "mesh" ? (
            isMobile ? (
              <TeamMobileBusView
                members={filteredMembers}
                selectedMemberId={activeMember?.id ?? null}
                onSelectMember={openMember}
              />
            ) : (
              <MeshNetworkCanvas
                members={members}
                network={network}
                matchedIds={matchedIds}
                hasActiveFilter={hasActiveFilter}
                searchOriginKey={`${selectedTeams.join(",")}|${selectedYear}|${searchQuery}`}
                selectedMemberId={activeMember?.id ?? null}
                onSelectMember={openMember}
              />
            )
          ) : view === "board" ? (
            <TeamBoardView
              members={filteredMembers}
              selectedMemberId={activeMember?.id ?? null}
              onSelectMember={openMember}
            />
          ) : (
            <TeamListView
              members={filteredMembers}
              selectedMemberId={activeMember?.id ?? null}
              onSelectMember={openMember}
            />
          )}
        </>
      )}

      {/* Section Footer CTA ("Your node is missing.") */}
      <div className="relative overflow-hidden rounded-xl border border-border bg-surface p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden opacity-45">
          <span className="mesh-footer-packet top-4" style={{ animationDelay: "0s" }} />
          <span className="mesh-footer-packet bottom-5" style={{ animationDelay: "3.2s" }} />
        </div>

        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
              OPEN NETWORK
            </span>
            <h3 className="mt-1 font-display text-2xl font-bold text-soft-white sm:text-3xl">
              Your node is missing.
            </h3>
            <p className="mt-1 text-sm text-titanium">
              Join BUILD CLUB to connect with student builders across hardware, IoT, software, and design.
            </p>
          </div>

          <Magnetic>
            <ButtonLink href="/join" variant="primary" size="lg">
              BECOME A MEMBER
            </ButtonLink>
          </Magnetic>
        </div>
      </div>

      {/* Member Datasheet Drawer / Bottom Sheet */}
      <TeamDatasheetPanel
        member={activeMember}
        onClose={closeMember}
        onPrev={() => stepMember(-1)}
        onNext={() => stepMember(1)}
      />
    </section>
  );
}
