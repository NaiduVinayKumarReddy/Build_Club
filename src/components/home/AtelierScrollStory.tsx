"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCinematic } from "@/components/cinematic/CinematicProvider";

export function AtelierMarqueeStrip() {
  const { reduceEffects } = useCinematic();
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduceEffects || !trackRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      if (trackRef.current) {
        gsap.fromTo(
          trackRef.current,
          { xPercent: -2.5 },
          {
            xPercent: 2.5,
            ease: "none",
            scrollTrigger: {
              trigger: trackRef.current,
              start: "top bottom",
              end: "bottom top",
              scrub: 1,
            },
          }
        );
      }
    });

    return () => ctx.revert();
  }, [reduceEffects]);

  return (
    <div className="overflow-hidden border-y border-copper/30 bg-[#121817] py-5 text-soft-white">
      <div
        ref={trackRef}
        className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-[clamp(16px,4vw,48px)]"
      >
        <p className="font-display text-lg font-bold tracking-tight text-soft-white sm:text-2xl">
          THINK. EXPERIMENT. BUILD.{" "}
          <span className="text-accent">BREAK. CREATE. REPEAT.</span>
        </p>
        <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-secondary">
          THE MAKERS&apos; MANIFESTO
        </span>
      </div>
    </div>
  );
}
