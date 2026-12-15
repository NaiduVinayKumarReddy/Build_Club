"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export function HomeScrollEffects() {
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      if (barRef.current) {
        gsap.fromTo(
          barRef.current,
          { xPercent: -2 },
          {
            xPercent: 2,
            ease: "none",
            scrollTrigger: {
              trigger: barRef.current,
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
    <div ref={barRef} className="will-change-transform">
      <p className="font-display text-lg font-bold tracking-tight text-text-primary sm:text-xl">
        THINK. EXPERIMENT. BUILD. BREAK. CREATE. REPEAT.
      </p>
    </div>
  );
}
