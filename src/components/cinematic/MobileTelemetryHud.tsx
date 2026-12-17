"use client";

import React, { useEffect, useRef } from "react";
import { useIsMobileOrTablet } from "@/hooks/useMediaQuery";

/**
 * Clean mobile-only (<1024px) top scroll progress trace below the sticky header.
 * Zero overlapping floating badges and zero fake system labels.
 */
export function MobileTelemetryHud() {
  const isMobileOrTablet = useIsMobileOrTablet();
  const barRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMobileOrTablet) return;

    let rafId = 0;
    const updateBus = () => {
      rafId = 0;
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      if (barRef.current) {
        barRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateBus);
    };

    updateBus();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isMobileOrTablet]);

  if (!isMobileOrTablet) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-16 right-0 left-0 z-40 h-[2px] bg-[rgba(243,241,234,0.06)] lg:hidden"
    >
      <div
        ref={barRef}
        className="h-full w-full origin-left bg-gradient-to-r from-[#E8672A] via-[#FF8A4C] to-[#B6F23A] shadow-[0_0_8px_rgba(232,103,42,0.75)]"
        style={{ transform: "scaleX(0)" }}
      />
    </div>
  );
}
