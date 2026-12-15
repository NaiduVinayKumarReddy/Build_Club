"use client";

import React from "react";
import { useCinematic } from "./CinematicProvider";

export function FilmOverlay() {
  const { reduceEffects, letterbox } = useCinematic();

  return (
    <>
      {/* 35mm Film Grain + Radial Vignette */}
      {!reduceEffects && (
        <div
          aria-hidden="true"
          className="film-grain-layer pointer-events-none fixed inset-0 z-30 opacity-55 mix-blend-overlay"
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-30"
        style={{
          background:
            "radial-gradient(circle at 50% 45%, transparent 60%, rgba(11, 15, 14, 0.52) 100%)",
        }}
      />

      {/* 2.39:1 Letterbox Bars (controlled by Hammer Strike & active scenes) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 right-0 left-0 z-30 bg-obsidian transition-transform duration-500 ease-out"
        style={{
          height: "28px",
          transform: letterbox && !reduceEffects ? "translateY(0)" : "translateY(-100%)",
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed right-0 bottom-0 left-0 z-30 bg-obsidian transition-transform duration-500 ease-out"
        style={{
          height: "28px",
          transform: letterbox && !reduceEffects ? "translateY(0)" : "translateY(100%)",
        }}
      />
    </>
  );
}
