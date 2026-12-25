"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Cpu, Mail, Radio, ShieldCheck } from "lucide-react";
import { motion } from "motion/react";
import { useAutoplayWithTouchPause } from "@/hooks/useAutoplayWithTouchPause";
import { useIsMobileOrTablet } from "@/hooks/useMediaQuery";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { TeamMember } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Z\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 0 && !/^(dr|prof|mr|ms|mrs)$/i.test(w));
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return "FM";
}

function FacultyPortrait({
  coord,
  index = 0,
  sizeClass = "h-28 w-24 sm:h-32 sm:w-28",
}: {
  coord: TeamMember;
  index?: number;
  sizeClass?: string;
}) {
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";
  const isAlt = index % 2 === 1;
  const initials = getInitials(coord.name);

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-lg border bg-surface-secondary",
        isAlt ? "border-accent/55" : "border-accent-secondary/45",
        sizeClass
      )}
    >
      {coord.avatar_url ? (
        <Image
          src={coord.avatar_url}
          alt={coord.name}
          fill
          unoptimized={
            coord.avatar_url.startsWith("/api/") || /^https?:\/\//i.test(coord.avatar_url)
          }
          sizes="128px"
          className="object-cover"
        />
      ) : (
        <div className="relative flex h-full w-full items-center justify-center">
          <Image
            src={
              isAlt
                ? isLight
                  ? "/images/light/workshop/backdrop-robot-servo-640.webp"
                  : "/images/dark/workshop/backdrop-robot-servo-640.webp"
                : isLight
                ? "/images/light/workshop/backdrop-iot-desk-640.webp"
                : "/images/dark/workshop/backdrop-iot-desk-640.webp"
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
  index,
  drawn,
}: {
  coord: TeamMember;
  index: number;
  drawn: boolean;
}) {
  const isAlt = index % 2 === 1;
  const Icon = isAlt ? Cpu : Radio;

  return (
    <TiltCard
      maxTilt={4}
      hudCorners={false}
      className="group relative flex flex-col justify-between gap-5 p-6 xl:p-7"
    >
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
          stroke={isAlt ? "var(--accent)" : "var(--accent-secondary)"}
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

      <div className="relative z-20 flex items-center justify-between gap-3 border-b border-border pb-3">
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded border px-2.5 py-0.5 font-mono text-xs font-semibold",
            isAlt
              ? "border-accent/50 bg-accent/12 text-accent-text"
              : "border-accent-secondary/45 bg-accent-secondary/10 text-accent-secondary"
          )}
        >
          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
          {coord.working_group}
        </span>

        <span className="inline-flex items-center gap-1.5 font-mono text-xs text-titanium">
          <ShieldCheck className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
          Faculty Mentor
        </span>
      </div>

      <div className="relative z-20 flex items-start gap-5">
        <FacultyPortrait coord={coord} index={index} />

        <div className="min-w-0 flex-1">
          <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
            {coord.role}
          </p>
          <h3 className="mt-1 font-display text-2xl font-bold leading-tight text-soft-white">
            {coord.name}
          </h3>
          {coord.branch && (
            <p className="mt-1 font-mono text-xs text-text-muted">{coord.branch}</p>
          )}
          {coord.bio && (
            <p className="mt-2.5 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
              {coord.bio}
            </p>
          )}
        </div>
      </div>

      {coord.linkedin_url && (
        <div className="relative z-20 flex justify-end border-t border-border pt-3.5">
          <a
            href={coord.linkedin_url}
            target="_blank"
            rel="noreferrer"
            aria-label={`Profile for ${coord.name}`}
            className="inline-flex h-9 items-center gap-1.5 rounded border border-border bg-surface px-3 font-mono text-xs text-titanium hover:border-accent hover:text-accent"
          >
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
            <span>LinkedIn</span>
          </a>
        </div>
      )}
    </TiltCard>
  );
}

/**
 * Faculty Mentors driven cleanly from MongoDB team_members (group_type === "faculty").
 */
export function FacultyCoordinators({
  variant = "full",
  faculty = [],
}: {
  variant?: "full" | "compact";
  faculty?: TeamMember[];
}) {
  const isMobileOrTablet = useIsMobileOrTablet();
  const reducedMotion = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const dragStartX = useRef<number | null>(null);

  const count = faculty.length;

  const { pauseNow, scheduleResume, pauseBriefly, interactionProps } =
    useAutoplayWithTouchPause(4500, {
      enabled: isMobileOrTablet && variant === "full" && count > 1,
      itemCount: Math.max(1, count),
      containerRef: sectionRef,
      resumeDelayMs: 2500,
      onAdvance: () => {
        if (count > 1) setActiveIdx((prev) => (prev + 1) % count);
      },
    });

  useEffect(() => {
    if (count === 0) return;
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
  }, [reducedMotion, count]);

  if (count === 0) return null;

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
            href="/team"
            className="font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
          >
            Meet mentors →
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-1">
          {faculty.slice(0, 3).map((coord, idx) => (
            <div
              key={coord.id}
              className="glass-metal-subtle flex items-center gap-3 rounded-lg p-3"
            >
              <FacultyPortrait coord={coord} index={idx} sizeClass="h-14 w-14" />
              <div className="min-w-0 flex-1">
                <span className="font-mono text-xs font-semibold text-accent-secondary">
                  {coord.working_group}
                </span>
                <p className="truncate font-display text-sm font-bold text-soft-white">
                  {coord.name}
                </p>
                <p className="truncate font-mono text-xs text-titanium">
                  {coord.role}
                </p>
              </div>
            </div>
          ))}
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
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-border pb-3.5">
        <div>
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent-secondary">
            Our Mentors
          </span>
          <h2 className="mt-1 font-display text-[clamp(24px,3.2vw,40px)] font-bold tracking-tight text-soft-white">
            Faculty Mentors
          </h2>
        </div>

        {count > 1 && (
          <div className="inline-flex rounded-lg border border-border bg-surface-secondary p-1 lg:hidden">
            {faculty.map((c, idx) => (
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
                {c.name.split(" ")[0]}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="hidden grid-cols-2 gap-6 lg:grid">
        {faculty.map((coord, idx) => (
          <DesktopMentorPanel key={coord.id} coord={coord} index={idx} drawn={drawn} />
        ))}
      </div>

      <div
        role="region"
        aria-label="Faculty mentors carousel"
        tabIndex={0}
        className="relative focus:outline-none lg:hidden"
        style={{ perspective: "1000px" }}
        {...interactionProps}
        onKeyDown={(e) => {
          if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && count > 1) {
            e.preventDefault();
            pauseBriefly();
            setActiveIdx((prev) => (prev + 1) % count);
          }
        }}
        onPointerDown={(e) => {
          pauseNow();
          dragStartX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          scheduleResume();
          if (dragStartX.current === null || count <= 1) return;
          const dx = e.clientX - dragStartX.current;
          dragStartX.current = null;
          if (Math.abs(dx) > 36) {
            setActiveIdx((prev) => (prev + 1) % count);
          }
        }}
        onPointerCancel={() => {
          dragStartX.current = null;
          scheduleResume();
        }}
      >
        <div className="grid w-full">
          {faculty.map((coord, idx) => {
            const safeActive = activeIdx % count;
            const isActive = idx === safeActive;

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
                    ? "border-accent/65 shadow-[0_14px_32px_-14px_rgba(224,101,47,0.25)]"
                    : "border-border"
                )}
              >
                <div className="flex items-start gap-3.5">
                  <FacultyPortrait coord={coord} index={idx} sizeClass="h-24 w-20" />
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text">
                      {coord.role}
                    </p>
                    <h3 className="mt-0.5 font-display text-xl font-bold leading-snug text-soft-white">
                      {coord.name}
                    </h3>
                    {coord.bio && (
                      <p className="mt-1.5 text-sm leading-relaxed text-titanium">{coord.bio}</p>
                    )}
                  </div>
                </div>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
