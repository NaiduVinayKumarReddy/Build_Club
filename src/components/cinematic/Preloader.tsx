"use client";

import React, { useEffect, useState } from "react";
import { useCinematic } from "./CinematicProvider";

const SESSION_KEY = "buildclub-preloader-seen";

export function Preloader() {
  const { reduceEffects } = useCinematic();
  const [visible, setVisible] = useState(false);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (reduceEffects) return;
    if (window.sessionStorage.getItem(SESSION_KEY) === "1") return;

    const frameStart = requestAnimationFrame(() => {
      setVisible(true);
    });
    const start = performance.now();
    const duration = 950;

    let animId = 0;
    const step = (now: number) => {
      const pct = Math.min(100, Math.round(((now - start) / duration) * 100));
      setProgress(pct);
      if (pct < 100) {
        animId = requestAnimationFrame(step);
      } else {
        window.sessionStorage.setItem(SESSION_KEY, "1");
        setTimeout(() => setVisible(false), 120);
      }
    };
    animId = requestAnimationFrame(step);

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        window.sessionStorage.setItem(SESSION_KEY, "1");
        setVisible(false);
      }
    };
    window.addEventListener("keydown", onEsc);

    return () => {
      cancelAnimationFrame(frameStart);
      cancelAnimationFrame(animId);
      window.removeEventListener("keydown", onEsc);
    };
  }, [reduceEffects]);

  if (!visible) return null;

  return (
    <div
      role="status"
      aria-label="Booting BUILD CLUB Forge"
      className="atelier-grid fixed inset-0 z-[70] flex flex-col justify-between bg-obsidian p-6 sm:p-10"
    >
      <div className="flex items-center justify-between font-mono text-[11px] tracking-widest text-titanium">
        <span>BUILD CLUB // THE MAKERS&apos; STUDIO</span>
        <button
          type="button"
          onClick={() => {
            window.sessionStorage.setItem(SESSION_KEY, "1");
            setVisible(false);
          }}
          className="rounded border border-border bg-surface px-3 py-1 text-[10px] text-accent-secondary hover:border-accent cursor-pointer"
        >
          SKIP [ESC]
        </button>
      </div>

      <div className="mx-auto flex w-full max-w-xl flex-col gap-5">
        <div className="flex items-center gap-3">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#E0652F" strokeWidth="1.8" />
            <circle cx="12" cy="12" r="2.2" fill="#C6F24E" />
          </svg>
          <span className="font-mono text-xs tracking-widest text-accent-secondary">
            ATELIER // IGNITING THE FORGE
          </span>
        </div>

        <div className="h-[2px] w-full overflow-hidden bg-gunmetal">
          <div
            className="h-full bg-copper transition-[width] duration-75"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex items-center justify-between font-mono text-xs text-titanium tabular-nums">
          <span>PRELOADING HAMMER SEQUENCE &amp; SPARK RIG</span>
          <span className="font-semibold text-bone">
            {String(progress).padStart(3, "0")}%
          </span>
        </div>
      </div>

      <div className="font-mono text-[10px] tracking-widest text-text-muted">
        16.5449° N, 81.5212° E // THE FORGE FILM
      </div>
    </div>
  );
}
