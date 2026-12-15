"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function AtelierMarqueeStrip() {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      if (trackRef.current) {
        gsap.fromTo(
          trackRef.current,
          { xPercent: -3 },
          {
            xPercent: 3,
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
  }, []);

  return (
    <div className="overflow-hidden border-y border-concrete-ink/15 bg-concrete py-5 text-concrete-ink">
      <div
        ref={trackRef}
        className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8"
      >
        <p className="font-display text-lg font-bold tracking-tight sm:text-2xl">
          THINK. EXPERIMENT. BUILD. BREAK. CREATE. REPEAT.
        </p>
        <span className="font-mono text-xs font-semibold uppercase tracking-widest text-concrete-muted">
          01 // MANIFESTO — VISHNU INSTITUTE OF TECHNOLOGY
        </span>
      </div>
    </div>
  );
}
