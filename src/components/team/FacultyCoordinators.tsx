"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Cpu, Mail, Radio, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import {
  FACULTY_COORDINATORS,
  type FacultyCoordinator,
} from "@/lib/data/faculty";
import { useAutoplayWithTouchPause } from "@/hooks/useAutoplayWithTouchPause";
import { useIsMobileOrTablet } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { useTheme } from "@/components/theme/ThemeProvider";
import { cn } from "@/lib/utilities/cn";

function getInitials(name: string, division: "IoT" | "Robotics"): string {
  if (/to be announced|coming soon/i.test(name)) {
    return division === "IoT" ? "IO" : "RB";
  }
  const words = name
    .replace(/[^a-zA-Z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^(dr|prof|mr|ms|mrs)$/i.test(w));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return division === "IoT" ? "IO" : "RB";
}

function FacultyPortrait({
  coord,
  sizeClass = "h-28 w-24 sm:h-32 sm:w-28",
}: {
  coord: FacultyCoordinator;
  sizeClass?: string;
}) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";
  const isIot = coord.division === "IoT";
  const initials = getInitials(coord.name, coord.division);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg border bg-surface-secondary",
        isIot ? "border-accent-secondary/45" : "border-accent/55",
        sizeClass
      )}
    >
      {coord.photo ? (
        <Image
          src={coord.photo}
          alt={coord.name}
          fill
          sizes="128px"
          className="object-cover"
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center">
          <Image
            src={
              isIot
                ? isLight
                  ? "/images/light/workshop/backdrop-iot-desk-640.webp"
                  : "/images/dark/workshop/backdrop-iot-desk-640.webp"
                : isLight
                ? "/images/light/workshop/backdrop-robot-servo-640.webp"
                : "/images/dark/workshop/backdrop-robot-servo-640.webp"
            }
            alt=""
            fill
            sizes="128px"
            className="object-cover opacity-50 dark:opacity-40"
          />
          <span className="relative z-10 flex h-14 w-14 items-center justify-center rounded-full border border-border-strong bg-surface/92 font-display text-xl font-bold tracking-tight text-text-primary dark:border-[rgba(243,241,234,0.28)] dark:bg-[#0B0F0E]/90 dark:text-[#F3F1EA]">
            {initials}
          </span>
        </div>
      )}

      <Image
        src={
          isLight
            ? "/images/light/workshop/faculty-holo-sheen.webp"
            : "/images/dark/workshop/faculty-holo-sheen.webp"
        }
        alt=""
        fill
        sizes="128px"
        className="pointer-events-none object-cover opacity-20 mix-blend-multiply dark:opacity-55 dark:mix-blend-screen"
      />
    </div>
  );
}

function DesktopMentorPanel({
  coord,
  drawn,
}: {
  coord: FacultyCoordinator;
  drawn: boolean;
}) {
  const isIot = coord.division === "IoT";
  const Icon = isIot ? Radio : Cpu;

  return (
    <TiltCard
      maxTilt={4}
      hudCorners={false}
      className="group relative flex flex-col justify-between gap-5 p-6 xl:p-7"
    >
      {/* Animated Circuit Border Drawn on Scroll-In */}
      <svg
        aria-hidden="true"
        viewBox="0 0 600 280"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      >
        <rect
          x="1.5"
          y="1.5"
          width="597"
          height="277"
          rx="8"
          fill="none"
          stroke={isIot ? "var(--accent-secondary)" : "var(--accent)"}
          strokeWidth="1.5"
          strokeOpacity="0.45"
          pathLength="100"
          style={{
            strokeDasharray: "100",
            strokeDashoffset: drawn ? 0 : 100,
            transition: "stroke-dashoffset 1100ms cubic-bezier(0.16, 1, 0.3, 1)",
          }}
        />
      </svg>

      {/* Top Row */}
      <div className="relative z-20 flex items-center justify-between gap-3 border-b border-border pb-3">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-xs font-semibold",
            isIot
              ? "border-accent-secondary/45 bg-accent-secondary/10 text-accent-secondary"
              : "border-accent/50 bg-accent/12 text-accent-text"
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {coord.division}
        </span>

        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-titanium">
          <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
          Faculty Mentor
        </span>
      </div>

      {/* Main Card Body */}
      <div className="relative z-20 flex items-start gap-5">
        <FacultyPortrait coord={coord} />

        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
            {coord.role}
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-soft-white">
            {coord.name}
          </h3>
          <p className="mt-1 font-mono text-xs text-text-muted">
            {coord.department}
          </p>
          <p className="mt-2.5 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
            {coord.bio}
          </p>
        </div>
      </div>

      {/* Bottom Focus Areas */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3.5">
        <div className="flex flex-wrap gap-1.5">
          {coord.focusAreas.map((area) => (
            <span
              key={area}
              className="rounded border border-border bg-surface-secondary px-2.5 py-1 font-mono text-xs text-titanium"
            >
              {area}
            </span>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-text-muted">
            {coord.labName}
          </span>
          {coord.email && (
            <a
              href={`mailto:${coord.email}`}
              aria-label={`Email ${coord.name}`}
              className="inline-flex h-9 w-9 items-center justify-center rounded border border-border bg-surface text-titanium hover:border-accent hover:text-accent"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </TiltCard>
  );
}

/**
 * Faculty Mentors section for IoT & Robotics.
 * - Desktop (>=1024px): Side-by-side mentor cards.
 * - Mobile (<1024px): Auto-looping card showcase that pauses on touch/drag/hover/focus
 *   and resumes ~2.5s after release (zero play/pause buttons).
 */
export function FacultyCoordinators({
  variant = "full",
}: {
  variant?: "full" | "compact";
}) {
  const isMobileOrTablet = useIsMobileOrTablet();
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const dragStartX = useRef<number | null>(null);

  const { pauseNow, scheduleResume, pauseBriefly, interactionProps } =
    useAutoplayWithTouchPause(4500, {
      enabled: isMobileOrTablet && variant === "full",
      itemCount: FACULTY_COORDINATORS.length,
      containerRef: sectionRef,
      resumeDelayMs: 2500,
      onAdvance: () => {
        setActiveIdx((prev) => (prev + 1) % FACULTY_COORDINATORS.length);
      },
    });

  useEffect(() => {
    if (reducedMotion) {
      const id = requestAnimationFrame(() => setDrawn(true));
      return () => cancelAnimationFrame(id);
    }
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setDrawn(true);
          obs.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [reducedMotion]);

  if (variant === "compact") {
    return (
      <div className="glass-metal hud-corners flex h-full w-full flex-col justify-between gap-4 rounded-lg p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <span className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
              Our Mentors
            </span>
            <h3 className="font-display text-lg font-bold text-soft-white">
              Faculty Mentors
            </h3>
          </div>
          <Link
            href="/team#faculty-coordinators"
            className="font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
          >
            Meet mentors →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-1">
          {FACULTY_COORDINATORS.map((coord) => {
            const isIot = coord.division === "IoT";
            return (
              <div
                key={coord.id}
                className="glass-metal-subtle flex items-center gap-3 rounded-lg p-3"
              >
                <FacultyPortrait coord={coord} sizeClass="h-14 w-14" />
                <div className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "font-mono text-xs font-semibold",
                      isIot ? "text-accent-secondary" : "text-accent-text"
                    )}
                  >
                    {coord.division}
                  </span>
                  <p className="truncate font-display text-sm font-bold text-soft-white">
                    {coord.name}
                  </p>
                  <p className="truncate font-mono text-xs text-titanium">
                    {coord.role}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <section
      id="faculty-coordinators"
      ref={sectionRef}
      aria-label="Our Mentors"
      className="relative flex flex-col gap-5"
    >
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3.5">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent-secondary">
            Our Mentors
          </span>
          <h2 className="mt-1 font-display text-[clamp(24px,3.2vw,40px)] font-bold tracking-tight text-soft-white">
            Faculty Mentors
          </h2>
        </div>

        {/* Mobile Division Switcher (no Pause/Play buttons) */}
        <div className="inline-flex rounded-lg border border-border bg-surface-secondary p-1 lg:hidden">
          {FACULTY_COORDINATORS.map((c, idx) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                setActiveIdx(idx);
                pauseBriefly();
              }}
              className={cn(
                "min-h-[38px] cursor-pointer rounded px-3 font-mono text-xs font-bold uppercase tracking-wider transition-colors",
                activeIdx === idx
                  ? "bg-accent text-on-accent"
                  : "text-text-secondary hover:text-text-primary"
              )}
            >
              {c.division}
            </button>
          ))}
        </div>
      </div>

      {/* Desktop: Wide Panels Side-by-Side */}
      <div className="hidden grid-cols-2 gap-6 lg:grid">
        {FACULTY_COORDINATORS.map((coord) => (
          <DesktopMentorPanel key={coord.id} coord={coord} drawn={drawn} />
        ))}
      </div>

      {/* Mobile/Tablet: Stacked Auto-Looping Card Deck (natural grid height, zero overlap) */}
      <div
        role="region"
        aria-label="Faculty mentors carousel"
        tabIndex={0}
        className="relative focus:outline-none lg:hidden"
        style={{ perspective: "1000px" }}
        {...interactionProps}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
            e.preventDefault();
            pauseBriefly();
            setActiveIdx((prev) => (prev + 1) % FACULTY_COORDINATORS.length);
          }
        }}
        onPointerDown={(e) => {
          pauseNow();
          dragStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          scheduleResume();
          if (dragStartX.current === null) return;
          const dx = e.clientX - dragStartX.current;
          dragStartX.current = null;
          if (Math.abs(dx) > 36) {
            setActiveIdx((prev) => (prev + 1) % FACULTY_COORDINATORS.length);
          }
        }}
        onPointerCancel={() => {
          dragStartX.current = null;
          scheduleResume();
        }}
      >
        <div className="grid w-full">
          {FACULTY_COORDINATORS.map((coord, idx) => {
            const isActive = idx === activeIdx;
            const isIot = coord.division === "IoT";
            const Icon = isIot ? Radio : Cpu;

            return (
              <motion.article
                key={coord.id}
                aria-hidden={!isActive}
                animate={
                  reducedMotion
                    ? { opacity: isActive ? 1 : 0 }
                    : {
                        y: isActive ? 0 : 10,
                        scale: isActive ? 1 : 0.96,
                        opacity: isActive ? 1 : 0,
                        zIndex: isActive ? 20 : 10,
                      }
                }
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                style={{
                  gridArea: "1 / 1",
                  pointerEvents: isActive ? "auto" : "none",
                }}
                className={cn(
                  "glass-metal flex flex-col justify-between gap-4 rounded-xl p-4 sm:p-5",
                  isActive
                    ? isIot
                      ? "border-accent-secondary/55 shadow-[0_14px_32px_-14px_rgba(68,90,0,0.22)] dark:shadow-[0_18px_40px_-14px_rgba(182,242,58,0.25)]"
                      : "border-accent/65 shadow-[0_14px_32px_-14px_rgba(224,101,47,0.25)] dark:shadow-[0_18px_40px_-14px_rgba(232,103,42,0.35)]"
                    : "border-border"
                )}
              >
                <div className="flex items-center justify-between border-b border-border pb-2.5">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-xs font-bold uppercase tracking-wider",
                      isIot
                        ? "border-accent-secondary/45 bg-accent-secondary/10 text-accent-secondary"
                        : "border-accent/50 bg-accent/12 text-accent-text"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    {coord.division}
                  </span>
                  <span className="font-mono text-xs text-text-muted">
                    {idx + 1} of 2
                  </span>
                </div>

                <div className="flex items-start gap-3.5">
                  <FacultyPortrait coord={coord} sizeClass="h-24 w-20" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
                      {coord.role}
                    </p>
                    <h3 className="mt-0.5 font-display text-xl font-bold leading-snug text-soft-white">
                      {coord.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-titanium">
                      {coord.bio}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                  <div className="flex flex-wrap gap-1.5">
                    {coord.focusAreas.map((area) => (
                      <span
                        key={area}
                        className="rounded border border-border bg-surface-secondary px-2.5 py-0.5 font-mono text-xs text-titanium"
                      >
                        {area}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono text-xs text-text-muted">
                    Swipe to see more
                  </span>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
