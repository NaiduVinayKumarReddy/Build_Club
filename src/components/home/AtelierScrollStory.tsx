"use client";

import React, { useEffect, useRef, useState } from "react";
import { Cpu, FlaskConical, Lightbulb, RotateCcw, Wrench } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { cn } from "@/lib/utilities/cn";

type StepId = "think" | "experiment" | "build" | "break" | "create" | "repeat";

interface CycleStep {
  id: StepId;
  word: string;
}

const STEPS: CycleStep[] = [
  { id: "think", word: "THINK." },
  { id: "experiment", word: "EXPERIMENT." },
  { id: "build", word: "BUILD." },
  { id: "break", word: "BREAK." },
  { id: "create", word: "CREATE." },
  { id: "repeat", word: "REPEAT." },
];

function CrackedChipIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <rect x="6" y="6" width="12" height="12" rx="2" />
      <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      {/* Zig-zag crack through the chip */}
      <path d="M9.5 7.5 13 11.5l-2 2 3.5 3.5" className="text-accent-secondary dark:text-[#B6F23A]" stroke="currentColor" />
    </svg>
  );
}

function StepIcon({ id, className }: { id: StepId; className?: string }) {
  switch (id) {
    case "think":
      return <Lightbulb className={className} aria-hidden="true" />;
    case "experiment":
      return <FlaskConical className={className} aria-hidden="true" />;
    case "build":
      return <Wrench className={className} aria-hidden="true" />;
    case "break":
      return <CrackedChipIcon className={className} />;
    case "create":
      return <Cpu className={className} aria-hidden="true" />;
    case "repeat":
      return <RotateCcw className={className} aria-hidden="true" />;
  }
}

/**
 * Interactive Robotics/IoT Process Loop Strip:
 * - Signal pulse travels along a thin circuit trace under the 6 words (~0.8s per word)
 * - Active word illuminates in forge orange with its matching icon
 * - "BREAK" triggers a crisp glitch/flicker; "REPEAT" loops the pulse back to the start
 * - Pauses cleanly when off-screen, tab hidden, or under prefers-reduced-motion
 */
export function AtelierMarqueeStrip() {
  const { reduceEffects } = useCinematic();
  const sectionRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => (typeof document === "undefined" ? true : !document.hidden)
  );

  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return () => document.removeEventListener("visibilitychange", onVis);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0.1 }
    );
    obs.observe(el);

    return () => {
      document.removeEventListener("visibilitychange", onVis);
      obs.disconnect();
    };
  }, []);

  useEffect(() => {
    if (reduceEffects || !inView || !tabVisible) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setActiveIndex((prev) => (prev + 1) % STEPS.length);
    }, 800);
    return () => window.clearInterval(timer);
  }, [reduceEffects, inView, tabVisible]);

  // Pulse dot travel percentage along the 6-node trace (aligned to center of node 0..5)
  const nodePercent = ((activeIndex + 0.5) / STEPS.length) * 100;
  const isReturning = !reduceEffects && activeIndex === 0;

  return (
    <section
      ref={sectionRef}
      aria-label="How we learn and build"
      className="relative overflow-hidden border-y border-border bg-surface-secondary py-[clamp(24px,4vw,36px)] text-text-primary dark:border-[rgba(243,241,234,0.1)] dark:bg-[#0D1214] dark:text-[#F3F1EA]"
    >
      <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-[clamp(16px,4vw,48px)]">
        {/* 6-Stage Word Sequence (2x3 clean stepper on mobile, single-row process bar on md+) */}
        <div className="relative">
          <ol className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3 md:grid-cols-6 md:gap-4">
            {STEPS.map((step, idx) => {
              const isActive = !reduceEffects ? idx === activeIndex : idx === 0;
              const isBreakGlitch = !reduceEffects && isActive && step.id === "break";
              const isPassed = !reduceEffects && idx < activeIndex;

              return (
                <li
                  key={step.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => setActiveIndex(idx)}
                  className="group relative flex cursor-pointer flex-col items-start md:items-center"
                >
                  <div
                    className={cn(
                      "flex items-center gap-1.5 transition-all duration-300 sm:gap-2",
                      isBreakGlitch && "bc-loop-break-glitch"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border transition-all duration-300",
                        isActive
                          ? "scale-100 border-accent bg-accent/15 text-accent-text opacity-100 dark:border-[#E8672A] dark:bg-[#E8672A]/18 dark:text-[#FF8A4C] dark:shadow-[0_0_12px_rgba(232,103,42,0.4)]"
                          : "scale-90 border-transparent bg-transparent text-text-muted opacity-55 dark:opacity-40"
                      )}
                    >
                      <StepIcon id={step.id} className="h-3.5 w-3.5" />
                    </span>

                    <span
                      className={cn(
                        "font-display text-[clamp(15px,3.8vw,24px)] font-bold tracking-tight transition-all duration-300",
                        isActive
                          ? "text-accent-text dark:text-[#FF8A4C] dark:drop-shadow-[0_0_14px_rgba(232,103,42,0.55)]"
                          : isPassed
                          ? "text-text-primary"
                          : "text-text-secondary group-hover:text-text-primary"
                      )}
                    >
                      {step.word}
                    </span>
                  </div>

                  {/* Mobile step trace dot indicator per cell */}
                  <div
                    aria-hidden="true"
                    className="mt-2 flex w-full items-center md:hidden"
                  >
                    <span
                      className={cn(
                        "h-[2px] flex-1 rounded-full transition-colors duration-300",
                        isActive
                          ? "bg-gradient-to-r from-[#E0652F] to-[#526C00] dark:to-[#B6F23A]"
                          : isPassed
                          ? "bg-accent/45"
                          : "bg-border"
                      )}
                    />
                    {isActive && (
                      <span className="ml-1 h-2 w-2 shrink-0 rounded-full bg-accent-secondary dark:bg-[#B6F23A] dark:shadow-[0_0_8px_#B6F23A]" />
                    )}
                  </div>
                </li>
              );
            })}
          </ol>

          {/* Desktop Circuit Trace Rail + Traveling Soft Lime Signal Pulse */}
          <div
            aria-hidden="true"
            className="relative mt-4 hidden h-5 w-full items-center md:flex"
          >
            {/* Thin horizontal PCB trace */}
            <div className="relative h-[2px] w-full rounded-full bg-[rgba(18,21,19,0.1)] dark:bg-[rgba(243,241,234,0.1)]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#A94016]/55 via-[#E0652F]/85 to-[#526C00] transition-[width] duration-500 ease-out dark:from-[#E8672A]/40 dark:via-[#FF8A4C]/70 dark:to-[#B6F23A]/85"
                style={{ width: `${nodePercent.toFixed(2)}%` }}
              />
            </div>

            {/* Subtle return loop-back arc line underneath */}
            <div
              className="pointer-events-none absolute inset-x-[8%] top-[14px] h-[5px] rounded-b-full border-x border-b border-[rgba(169,64,22,0.22)] dark:border-[rgba(232,103,42,0.2)]"
            />

            {/* 6 node pads */}
            {STEPS.map((step, idx) => {
              const leftPct = ((idx + 0.5) / STEPS.length) * 100;
              const isActive = !reduceEffects ? idx === activeIndex : idx === 0;
              return (
                <span
                  key={`pad-${step.id}`}
                  style={{ left: `${leftPct.toFixed(2)}%` }}
                  className={cn(
                    "absolute top-1/2 h-2 w-2 -translate-x-1/2 -translate-y-1/2 rounded-full border transition-all duration-300",
                    isActive
                      ? "scale-125 border-accent-secondary bg-accent-secondary dark:border-[#B6F23A] dark:bg-[#B6F23A] dark:shadow-[0_0_10px_rgba(182,242,58,0.85)]"
                      : "border-border-strong bg-surface-secondary dark:border-[rgba(243,241,234,0.28)] dark:bg-[#0D1214]"
                  )}
                />
              );
            })}

            {/* Moving soft lime pulse orb */}
            {!reduceEffects && (
              <span
                style={{ left: `${nodePercent.toFixed(2)}%` }}
                className={cn(
                  "pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent-secondary/35 blur-[2px] transition-[left] ease-out dark:bg-[#B6F23A]/35",
                  isReturning ? "duration-300" : "duration-500"
                )}
              />
            )}
          </div>
        </div>

        {/* Plain-English Subtitle */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 dark:border-[rgba(243,241,234,0.08)]">
          <p className="text-sm leading-relaxed text-text-secondary sm:text-[15px]">
            This is how we learn: try ideas, test them, fix what breaks, and start again.
          </p>
          <span className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
            Our Build Loop
          </span>
        </div>
      </div>
    </section>
  );
}
