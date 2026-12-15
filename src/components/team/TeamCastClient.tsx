"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Code2, ExternalLink } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { Reveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { playUiTickSound } from "@/lib/audio/forge-audio";
import type { TeamMember } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

type FilterGroup = "all" | "faculty" | "leadership" | "executive";

const HIERARCHY_TABS: Array<{ id: FilterGroup; label: string }> = [
  { id: "all", label: "ALL CAST" },
  { id: "faculty", label: "INSTITUTIONAL ADVISOR" },
  { id: "leadership", label: "CORE LEADS" },
  { id: "executive", label: "BUILDERS & EXEC" },
];

const GROUP_SECTIONS: Array<{
  type: TeamMember["group_type"];
  eyebrow: string;
  title: string;
}> = [
  { type: "faculty", eyebrow: "01 // INSTITUTIONAL ADVISOR", title: "Faculty Coordinator" },
  { type: "leadership", eyebrow: "02 // CORE LEADS", title: "Atelier Leads" },
  { type: "executive", eyebrow: "03 // TECHNICAL & DESIGN LEADS", title: "Domain Leads" },
  { type: "working_group", eyebrow: "04 // BUILDERS & OPS", title: "Operations & Mentors" },
];

function getInitials(name: string): string {
  const cleaned = name
    .replace(/\[Placeholder:\s*/gi, "")
    .replace(/\]/g, "")
    .trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return cleaned.slice(0, 2).toUpperCase() || "BC";
}

function getCircularOffset(idx: number, active: number, total: number): number {
  if (total <= 1) return 0;
  let diff = idx - active;
  if (diff > total / 2) diff -= total;
  if (diff < -total / 2) diff += total;
  return diff;
}

export function TeamCastClient({ members }: { members: TeamMember[] }) {
  const { reduceEffects, soundEnabled } = useCinematic();
  const [groupFilter, setGroupFilter] = useState<FilterGroup>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const dragStartX = useRef<number | null>(null);
  const wheelLockRef = useRef<number>(0);
  const isCompactDesktop = useSyncExternalStore(
    useCallback((cb: () => void) => {
      window.addEventListener("resize", cb);
      return () => window.removeEventListener("resize", cb);
    }, []),
    () => window.innerWidth < 1280,
    () => false
  );

  const visibleMembers = useMemo(() => {
    if (groupFilter === "all") return members;
    if (groupFilter === "executive") {
      return members.filter(
        (m) => m.group_type === "executive" || m.group_type === "working_group"
      );
    }
    return members.filter((m) => m.group_type === groupFilter);
  }, [members, groupFilter]);

  const safeIndex = Math.min(activeIndex, Math.max(0, visibleMembers.length - 1));
  const focused = visibleMembers[safeIndex] ?? members[0];

  const selectMember = useCallback(
    (next: number) => {
      if (visibleMembers.length === 0) return;
      if (soundEnabled) playUiTickSound();
      const wrapped = (next + visibleMembers.length) % visibleMembers.length;
      setActiveIndex(wrapped);
    },
    [visibleMembers.length, soundEnabled]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") selectMember(safeIndex + 1);
      else if (e.key === "ArrowLeft") selectMember(safeIndex - 1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [safeIndex, selectMember]);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartX.current === null) return;
    const dx = e.clientX - dragStartX.current;
    dragStartX.current = null;
    if (Math.abs(dx) > 42) {
      selectMember(dx < 0 ? safeIndex + 1 : safeIndex - 1);
    }
  };

  const onWheelStep = (e: React.WheelEvent<HTMLDivElement>) => {
    if (Math.abs(e.deltaX) < 16 && Math.abs(e.deltaY) < 16) return;
    const now = performance.now();
    if (now - wheelLockRef.current < 320) return;
    const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : 0;
    if (Math.abs(delta) > 16) {
      wheelLockRef.current = now;
      selectMember(delta > 0 ? safeIndex + 1 : safeIndex - 1);
    }
  };

  if (!focused) return null;

  return (
    <div className="flex flex-col gap-16">
      {/* HIERARCHY FILTER CHIPS */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Team hierarchy filter">
          {HIERARCHY_TABS.map((tab) => {
            const active = groupFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (soundEnabled) playUiTickSound();
                  setGroupFilter(tab.id);
                  setActiveIndex(0);
                }}
                className={cn(
                  "rounded px-3.5 py-2 font-mono text-[11px] uppercase tracking-wider transition-all cursor-pointer",
                  active
                    ? "border border-accent bg-accent font-bold text-obsidian"
                    : "glass-metal-subtle text-titanium hover:border-accent-secondary hover:text-soft-white"
                )}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-[11px] tracking-widest text-text-muted tabular-nums">
          REEL POSITION {String(safeIndex + 1).padStart(2, "0")} /{" "}
          {String(visibleMembers.length).padStart(2, "0")}
        </span>
      </div>

      {/* DESKTOP & TABLET CSS-3D SPOTLIGHT CAROUSEL (768px+, unclipped tall stage, 3 readable cards) */}
      {!reduceEffects && (
        <div className="hidden md:block">
          <div
            data-cursor="DRAG"
            onPointerDown={onPointerDown}
            onPointerUp={onPointerUp}
            onWheel={onWheelStep}
            className="glass-metal relative flex flex-col justify-between overflow-hidden rounded-xl pt-8 pb-6"
            style={{ minHeight: "clamp(700px, 86vh, 920px)" }}
          >
            {/* Spotlight Cone Beam on Center Focused Card */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-0 left-1/2 z-0 h-[560px] w-[420px] -translate-x-1/2 opacity-40"
              style={{
                background:
                  "conic-gradient(from 165deg at 50% -10%, transparent 0deg, rgba(224,101,47,0.34) 22deg, rgba(255,138,76,0.12) 40deg, transparent 58deg)",
              }}
            />

            {/* Giant Outlined Background Section Title */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-14 z-0 flex justify-center overflow-hidden px-6 select-none"
            >
              <span
                className="font-display text-[84px] font-bold uppercase leading-none tracking-[-0.05em] whitespace-nowrap opacity-15 lg:text-[132px]"
                style={{
                  WebkitTextStroke: "1.5px rgba(244, 241, 234, 0.55)",
                  color: "transparent",
                }}
              >
                {focused.working_group}
              </span>
            </div>

            {/* Luminous Glowing Floor Ring */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-20 left-1/2 z-0 h-28 w-[640px] -translate-x-1/2 rounded-full border border-copper/35 opacity-60 lg:w-[860px]"
              style={{
                boxShadow:
                  "0 0 60px rgba(224, 101, 47, 0.25), inset 0 0 36px rgba(198, 242, 78, 0.08)",
                transform: "rotateX(72deg)",
              }}
            />

            {/* CSS 3D Stage */}
            <div
              className="relative z-10 flex w-full flex-1 items-center justify-center py-4 select-none"
              style={{ perspective: "1450px" }}
            >
              <div
                className="relative h-[620px] w-full"
                style={{ transformStyle: "preserve-3d" }}
              >
                {visibleMembers.map((member, idx) => {
                  const offset = getCircularOffset(idx, safeIndex, visibleMembers.length);
                  const isFocused = offset === 0;
                  const isLeft = offset === -1;
                  const isRight = offset === 1;
                  const isVisible = isFocused || isLeft || isRight;

                  const spreadX = isCompactDesktop ? 235 : 365;
                  const translateX = isFocused
                    ? 0
                    : isLeft
                    ? -spreadX
                    : isRight
                    ? spreadX
                    : offset * 520;
                  const translateZ = isFocused ? 40 : isVisible ? -130 : -340;
                  const rotateY = isFocused ? 0 : isLeft ? 30 : isRight ? -30 : offset > 0 ? -42 : 42;
                  const scale = isFocused ? 1 : isVisible ? 0.8 : 0.65;
                  const opacity = isFocused ? 1 : isVisible ? 0.72 : 0;
                  const initials = getInitials(member.name);

                  return (
                    <article
                      key={member.id}
                      onClick={() => {
                        if (!isFocused && isVisible) selectMember(idx);
                      }}
                      aria-hidden={!isVisible}
                      style={{
                        position: "absolute",
                        left: "50%",
                        top: "50%",
                        transform: `translate3d(calc(-50% + ${translateX}px), -50%, ${translateZ}px) rotateY(${rotateY}deg) scale(${scale})`,
                        opacity,
                        backfaceVisibility: "hidden",
                        zIndex: isFocused ? 30 : isVisible ? 20 : 10,
                        transition:
                          "transform 620ms cubic-bezier(0.16, 1, 0.3, 1), opacity 420ms ease",
                        pointerEvents: isVisible ? "auto" : "none",
                      }}
                      className={cn(
                        "glass-metal flex w-[330px] min-h-[500px] flex-col justify-between rounded-xl p-6 xl:w-[420px] xl:min-h-[580px] xl:p-7",
                        isFocused
                          ? "border-accent shadow-[0_24px_60px_-14px_rgba(224,101,47,0.42)]"
                          : "cursor-pointer border-border hover:border-accent-secondary"
                      )}
                    >
                      {/* Card Top Credit Bar */}
                      <div className="flex items-center justify-between border-b border-border pb-3 font-mono text-[11px] text-accent-secondary">
                        <span>ID {"//"} {String(idx + 1).padStart(2, "0")}</span>
                        <Badge variant={isFocused ? "accent" : "neutral"}>
                          {member.working_group}
                        </Badge>
                      </div>

                      {/* Full-Height Portrait or Glowing Hex Monogram Frame */}
                      <div className="my-4 flex flex-1 flex-col items-center justify-center">
                        {member.avatar_url ? (
                          <div className="relative h-56 w-56 overflow-hidden rounded-lg border-2 border-accent shadow-[0_0_32px_rgba(224,101,47,0.3)]">
                            <Image
                              src={member.avatar_url}
                              alt={member.name}
                              fill
                              sizes="224px"
                              className="object-cover"
                            />
                          </div>
                        ) : (
                          <div className="relative flex h-48 w-48 items-center justify-center">
                            <svg
                              viewBox="0 0 120 120"
                              className="absolute inset-0 h-full w-full"
                              aria-hidden="true"
                            >
                              <polygon
                                points="60,6 108,33 108,87 60,114 12,87 12,33"
                                fill="#121817"
                                stroke={isFocused ? "#E0652F" : "#3E4C49"}
                                strokeWidth="2.5"
                              />
                              <polygon
                                points="60,16 98,38 98,82 60,104 22,82 22,38"
                                fill="none"
                                stroke={isFocused ? "#C6F24E" : "#2A3432"}
                                strokeWidth="1"
                                strokeDasharray="5 3"
                              />
                            </svg>
                            <span className="relative z-10 font-display text-5xl font-bold tracking-tight text-soft-white">
                              {initials}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Name, Role, Bio, Branch, Socials — Zero Clipping */}
                      <div className="flex flex-col gap-3 border-t border-border pt-4">
                        <div>
                          <span className="font-mono text-[11px] font-semibold uppercase tracking-wider text-accent-secondary">
                            {member.role}
                          </span>
                          <h2 className="mt-1 font-display text-2xl font-bold leading-snug text-soft-white">
                            {member.name}
                          </h2>
                        </div>

                        <p className="text-sm leading-relaxed text-titanium">{member.bio}</p>

                        <div className="flex items-center justify-between pt-2">
                          <span className="font-mono text-[11px] text-text-muted">
                            {[member.branch, member.year_label].filter(Boolean).join(" · ")}
                          </span>
                          <div className="flex items-center gap-2">
                            {member.github_url && (
                              <a
                                href={member.github_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.name} GitHub`}
                                className="glass-metal-subtle rounded p-1.5 text-titanium hover:text-accent"
                              >
                                <Code2 className="h-4 w-4" />
                              </a>
                            )}
                            {member.linkedin_url && (
                              <a
                                href={member.linkedin_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                aria-label={`${member.name} LinkedIn`}
                                className="glass-metal-subtle rounded p-1.5 text-titanium hover:text-accent-secondary"
                              >
                                <ExternalLink className="h-4 w-4" />
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>

            {/* Bottom Carousel Navigation Controls */}
            <div className="relative z-20 mx-auto flex w-full max-w-2xl items-center justify-between gap-4 border-t border-border px-6 pt-5">
              <button
                type="button"
                onClick={() => selectMember(safeIndex - 1)}
                aria-label="Previous team member"
                className="glass-metal-subtle inline-flex items-center gap-2 rounded px-4 py-2 font-mono text-xs text-soft-white hover:border-accent cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>PREV</span>
              </button>

              <div className="flex items-center gap-2">
                {visibleMembers.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectMember(idx)}
                    aria-label={`Focus ${m.name}`}
                    className={cn(
                      "h-2.5 rounded-full transition-all cursor-pointer",
                      idx === safeIndex
                        ? "w-7 bg-accent"
                        : "w-2.5 bg-border-strong hover:bg-titanium"
                    )}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={() => selectMember(safeIndex + 1)}
                aria-label="Next team member"
                className="glass-metal-subtle inline-flex items-center gap-2 rounded px-4 py-2 font-mono text-xs text-soft-white hover:border-accent cursor-pointer"
              >
                <span>NEXT</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MOBILE SWIPEABLE SNAP CARD (>= 300x440, thumb controls, 0 horizontal scroll) */}
      <div className="md:hidden">
        <div
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
          className="glass-metal hud-corners mx-auto flex min-h-[450px] w-full flex-col justify-between gap-5 rounded-xl p-6"
        >
          <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-widest text-accent-secondary">
            <span>
              {focused.role} {"//"} ID {String(safeIndex + 1).padStart(2, "0")}
            </span>
            <span>{focused.branch || "MEMBER"}</span>
          </div>

          <div className="flex flex-col items-center gap-4 text-center">
            {focused.avatar_url ? (
              <div className="relative h-28 w-28 overflow-hidden rounded-full border-2 border-accent">
                <Image
                  src={focused.avatar_url}
                  alt={focused.name}
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              </div>
            ) : (
              <div className="flex h-28 w-28 items-center justify-center rounded-full border-2 border-accent/80 bg-surface-secondary font-display text-3xl font-bold text-soft-white shadow-[0_0_24px_rgba(224,101,47,0.28)]">
                {getInitials(focused.name)}
              </div>
            )}
            <div>
              <Badge variant="secondary">{focused.working_group}</Badge>
              <h2 className="mt-2 font-display text-2xl font-bold text-soft-white">
                {focused.name}
              </h2>
            </div>
          </div>

          <p className="text-center text-sm leading-relaxed text-titanium">{focused.bio}</p>

          <div className="flex items-center justify-between border-t border-border pt-4">
            <button
              type="button"
              onClick={() => selectMember(safeIndex - 1)}
              className="glass-metal-subtle inline-flex items-center gap-1.5 rounded px-3.5 py-2 font-mono text-xs text-soft-white cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> PREV
            </button>
            <div className="flex gap-1.5">
              {visibleMembers.map((m, idx) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => selectMember(idx)}
                  aria-label={`Select ${m.name}`}
                  className={cn(
                    "h-2 w-2 rounded-full transition-colors cursor-pointer",
                    idx === safeIndex ? "bg-accent" : "bg-border-strong"
                  )}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={() => selectMember(safeIndex + 1)}
              className="glass-metal-subtle inline-flex items-center gap-1.5 rounded px-3.5 py-2 font-mono text-xs text-soft-white cursor-pointer"
            >
              NEXT <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* LARGE CAST POSTER DIRECTORY SECTIONS (min 320px grid cards, hover lift, rim glow) */}
      <div className="cv-auto flex flex-col gap-14">
        {GROUP_SECTIONS.map((group) => {
          const groupMembers = members.filter((m) => m.group_type === group.type);
          if (groupMembers.length === 0) return null;

          return (
            <section key={group.type} aria-label={group.title} className="flex flex-col gap-6">
              <div className="flex flex-wrap items-end justify-between gap-2 border-b border-border pb-3">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                    {group.eyebrow}
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-bold text-soft-white sm:text-4xl">
                    {group.title}
                  </h2>
                </div>
                <span className="font-mono text-xs text-text-muted tabular-nums">
                  {String(groupMembers.length).padStart(2, "0")} PROFILES
                </span>
              </div>

              <div className="grid grid-cols-1 gap-6 sm:grid-cols-[repeat(auto-fit,minmax(320px,1fr))]">
                {groupMembers.map((member, idx) => (
                  <Reveal key={member.id} delay={idx * 0.05}>
                    <TiltCard className="group flex h-full min-h-[280px] flex-col justify-between gap-6 p-7 transition-transform duration-300 hover:-translate-y-1">
                      <div className="flex flex-col gap-5">
                        <div className="flex items-start justify-between gap-3">
                          {member.avatar_url ? (
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-accent/70">
                              <Image
                                src={member.avatar_url}
                                alt={member.name}
                                fill
                                sizes="64px"
                                className="object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-accent/70 bg-surface-secondary font-display text-lg font-bold text-accent shadow-[0_0_20px_rgba(224,101,47,0.22)]">
                              {getInitials(member.name)}
                            </div>
                          )}

                          <div className="flex flex-col items-end gap-1.5">
                            <Badge variant="secondary">{member.working_group}</Badge>
                            <span className="font-mono text-[10px] text-text-muted">
                              CAST {"//"} {String(idx + 1).padStart(2, "0")}
                            </span>
                          </div>
                        </div>

                        <div>
                          <h3 className="font-display text-2xl font-bold text-soft-white transition-colors group-hover:text-accent">
                            {member.name}
                          </h3>
                          <p className="mt-1 font-mono text-xs font-medium text-accent-secondary">
                            {member.role}
                          </p>
                        </div>

                        <p className="text-sm leading-relaxed text-titanium">{member.bio}</p>
                      </div>

                      <div className="flex items-center justify-between border-t border-border pt-4">
                        <span className="font-mono text-[11px] text-text-muted">
                          {[member.branch, member.year_label].filter(Boolean).join(" · ")}
                        </span>
                        <div className="flex items-center gap-2.5">
                          {member.github_url && (
                            <a
                              href={member.github_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${member.name} GitHub`}
                              className="text-titanium hover:text-accent"
                            >
                              <Code2 className="h-4 w-4" />
                            </a>
                          )}
                          {member.linkedin_url && (
                            <a
                              href={member.linkedin_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={`${member.name} LinkedIn`}
                              className="text-titanium hover:text-accent-secondary"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    </TiltCard>
                  </Reveal>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
