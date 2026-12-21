"use client";

import React from "react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useCinematic } from "./CinematicProvider";

export function FilmOverlay() {
  const { reduceEffects, letterbox } = useCinematic();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  return (
    <>
      {/* Paper Grain (light <= 0.05) / 35mm Film Grain (dark) + Radial Vignette */}
      {!reduceEffects && (
        <div
          aria-hidden="true"
          className="film-grain-layer pointer-events-none fixed inset-0 z-30"
          style={{
            opacity: isLight ? 0.045 : 0.55,
            mixBlendMode: isLight ? "multiply" : "overlay",
          }}
        />
      )}
      {isLight && !reduceEffects && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30"
          style={{
            background:
              "radial-gradient(circle at 14% 12%, rgba(255, 248, 232, 0.28) 0%, transparent 52%)",
          }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
        style={{
          background: isLight
            ? "radial-gradient(circle at 50% 45%, transparent 64%, rgba(120, 108, 92, 0.14) 100%)"
            : "radial-gradient(circle at 50% 45%, transparent 60%, rgba(11, 15, 14, 0.52) 100%)",
        }}
      />

      {/* 2.39:1 Letterbox Bars (controlled by active scenes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 left-0 z-30 bg-background transition-transform duration-500 ease-out"
        style={{
          height: "28px",
          transform: letterbox && !reduceEffects ? "translateY(0)" : "translateY(-100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 left-0 z-30 bg-background transition-transform duration-500 ease-out"
        style={{
          height: "28px",
          transform: letterbox && !reduceEffects ? "translateY(0)" : "translateY(100%)",
        }}
      />
    </>
  );
}
