"use client";

import React, { useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { cn } from "@/lib/utilities/cn";

const CYCLE_STEPS = [
  {
    step: "01",
    label: "IDEA",
    note: "Spot a friction point or wild hardware hypothesis inside the lab.",
    image: "/images/about-blueprint-sketch.webp",
  },
  {
    step: "02",
    label: "DESIGN",
    note: "Draft KiCad schematics, CAD tolerances, and mechanical boundaries.",
    image: "/images/journal-hero-logbook.webp",
  },
  {
    step: "03",
    label: "PROTOTYPE",
    note: "Mill brackets, solder boards, and wire the first physical loop.",
    image: "/images/about-cnc-laser.webp",
  },
  {
    step: "04",
    label: "TEST",
    note: "Run oscilloscope checks, thermal load traces, and field telemetry.",
    image: "/images/about-testing-rig.webp",
  },
  {
    step: "05",
    label: "BREAK",
    note: "Push real-world limits and find where assumptions crack.",
    image: "/images/macro-soldering.webp",
  },
  {
    step: "06",
    label: "IMPROVE",
    note: "Revise PCB copper planes, tolerances, and embedded safety loops.",
    image: "/images/macro-esp32.webp",
  },
  {
    step: "07",
    label: "BUILD",
    note: "Ship verified systems and publish every lesson cleanly.",
    image: "/images/activity-demos.webp",
  },
];

export function BuildCycleTimeline() {
  const { reduceEffects } = useCinematic();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const [activeStep, setActiveStep] = useState(0);

  useEffect(() => {
    if (reduceEffects) return;
    if (typeof window === "undefined" || window.innerWidth < 1024) return;
    const wrapper = wrapperRef.current;
    const track = trackRef.current;
    const line = lineRef.current;
    if (!wrapper || !track) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      const scrollDist = Math.max(0, track.scrollWidth - wrapper.clientWidth + 48);
      if (scrollDist <= 20) return;

      gsap.to(track, {
        x: -scrollDist,
        ease: "none",
        scrollTrigger: {
          trigger: wrapper,
          start: "top 16%",
          end: `+=${Math.min(scrollDist * 1.15, 1900)}`,
          scrub: 0.8,
          pin: true,
          invalidateOnRefresh: true,
          onUpdate: (self) => {
            if (line) {
              line.style.transform = `scaleX(${self.progress})`;
            }
            const nextIdx = Math.min(
              CYCLE_STEPS.length - 1,
              Math.floor(self.progress * CYCLE_STEPS.length)
            );
            setActiveStep(nextIdx);
          },
        },
      });
    }, wrapperRef);

    return () => ctx.revert();
  }, [reduceEffects]);

  return (
    <section
      ref={wrapperRef}
      className="relative overflow-hidden border-y border-border bg-[#0E1312] py-[clamp(48px,7vw,96px)]"
    >
      <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
              THE KINETIC BUILD CYCLE
            </span>
            <h2 className="mt-2 font-display text-[clamp(30px,4vw,52px)] font-bold leading-[1.02] tracking-tight text-soft-white [text-wrap:balance]">
              From spark to shipped machine in seven steps.
            </h2>
          </div>

          <span className="hidden font-mono text-xs tracking-wider text-text-muted lg:inline">
            STAGE {String(activeStep + 1).padStart(2, "0")} / 07
          </span>
        </div>

        {/* Desktop Copper Progress Rail */}
        <div className="relative mb-8 hidden h-[2px] w-full bg-gunmetal lg:block">
          <div
            ref={lineRef}
            className="h-full w-full origin-left bg-gradient-to-r from-accent to-accent-secondary"
            style={{ transform: reduceEffects ? "scaleX(1)" : "scaleX(0.14)" }}
          />
        </div>

        {/* Desktop Pinned Horizontal Strip / Mobile Clean Vertical Stack */}
        <div
          ref={trackRef}
          className="flex flex-col gap-5 lg:flex-row lg:gap-6 lg:will-change-transform"
        >
          {CYCLE_STEPS.map((stage, idx) => {
            const lit = reduceEffects || idx <= activeStep;
            return (
              <article
                key={stage.step}
                onClick={() => setActiveStep(idx)}
                className={cn(
                  "glass-metal group relative flex w-full shrink-0 flex-col justify-between overflow-hidden rounded-xl border transition-all duration-300 lg:w-[330px]",
                  lit
                    ? "border-accent/65 shadow-[0_18px_40px_-14px_rgba(224,101,47,0.28)]"
                    : "border-border opacity-70"
                )}
              >
                <div className="relative h-44 overflow-hidden">
                  <CinematicImage
                    src={stage.image}
                    alt={`${stage.label} workshop step`}
                    fill
                    sizes="(max-width: 1024px) 100vw, 330px"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/30 to-transparent" />
                  <span
                    className={cn(
                      "absolute top-3 left-3 rounded px-2.5 py-1 font-mono text-xs font-bold tabular-nums",
                      lit
                        ? "bg-accent text-obsidian"
                        : "bg-surface text-titanium border border-border"
                    )}
                  >
                    {stage.step}
                  </span>
                </div>

                <div className="flex flex-1 flex-col justify-between gap-2 p-5">
                  <h3 className="font-display text-2xl font-bold tracking-tight text-soft-white">
                    {stage.label}
                  </h3>
                  <p className="text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                    {stage.note}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
