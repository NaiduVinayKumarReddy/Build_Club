"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCinematic } from "@/components/cinematic/CinematicProvider";

const PRELOADER_SEEN_KEY = "buildclub-preloader-seen-v1";
const LINE_DURATION_SEC = 0.35;
const EXIT_DURATION_SEC = 0.22;
const FAILSAFE_MS = 1400;

function readPreloaderSkipped(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return true;
  try {
    return window.sessionStorage.getItem(PRELOADER_SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markPreloaderSeen() {
  try {
    window.sessionStorage.setItem(PRELOADER_SEEN_KEY, "1");
  } catch {
    // Ignore restricted sessionStorage errors (private browsing / sandboxed frames)
  }
}

export function Preloader() {
  const { setPreloaderActive, notifyNavbarDock, setScrollLocked } = useCinematic();
  const [mounted, setMounted] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const logoSvgRef = useRef<SVGSVGElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);

  const exitingRef = useRef(false);
  const unmountedRef = useRef(false);

  const setShellInert = useCallback((inert: boolean) => {
    const shell = document.getElementById("bc-page-shell");
    if (!shell) return;
    if (inert) {
      shell.setAttribute("inert", "");
    } else {
      shell.removeAttribute("inert");
    }
  }, []);

  const applyScrollLock = useCallback(
    (lock: boolean) => {
      setScrollLocked(lock);
      const html = document.documentElement;
      const body = document.body;
      if (lock) {
        html.style.overflow = "hidden";
        body.style.overflow = "hidden";
      } else {
        html.style.overflow = "";
        body.style.overflow = "";
      }
    },
    [setScrollLocked]
  );

  const finishAndUnmount = useCallback(() => {
    if (unmountedRef.current) return;
    unmountedRef.current = true;
    markPreloaderSeen();
    (window as unknown as { __bcPreloaderDone?: boolean }).__bcPreloaderDone = true;
    setShellInert(false);
    applyScrollLock(false);
    setPreloaderActive(false);
    notifyNavbarDock();
    window.dispatchEvent(new CustomEvent("buildclub:loader-revealing"));
    window.dispatchEvent(new CustomEvent("buildclub:loader-docked"));
    setMounted(false);
  }, [applyScrollLock, notifyNavbarDock, setPreloaderActive, setShellInert]);

  const runExit = useCallback(() => {
    if (exitingRef.current || unmountedRef.current) return;
    exitingRef.current = true;

    markPreloaderSeen();
    (window as unknown as { __bcPreloaderDone?: boolean }).__bcPreloaderDone = true;
    setShellInert(false);
    applyScrollLock(false);
    window.dispatchEvent(new CustomEvent("buildclub:loader-revealing"));

    const rootEl = rootRef.current;
    const stageEl = stageRef.current;
    if (!rootEl) {
      finishAndUnmount();
      return;
    }

    const exitTl = gsap.timeline({
      onComplete: finishAndUnmount,
    });

    if (stageEl) {
      exitTl.to(
        stageEl,
        {
          y: -12,
          scale: 0.98,
          opacity: 0,
          duration: EXIT_DURATION_SEC,
          ease: "power2.out",
        },
        0
      );
    }

    exitTl.to(
      rootEl,
      {
        opacity: 0,
        duration: EXIT_DURATION_SEC,
        ease: "power2.out",
      },
      0
    );
  }, [applyScrollLock, finishAndUnmount, setShellInert]);

  // Synchronously hide preloader before first paint on reduced-motion or repeat session visits
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    root.classList.add("bc-preloader-hydrated");

    if (readPreloaderSkipped()) {
      root.style.display = "none";
      setShellInert(false);
    }
  }, [setShellInert]);

  // Run fast (<1.2s), deterministic gradient-line intro with 2s failsafe
  useEffect(() => {
    if (readPreloaderSkipped() || unmountedRef.current) {
      const raf = requestAnimationFrame(finishAndUnmount);
      return () => cancelAnimationFrame(raf);
    }

    let cancelled = false;
    setPreloaderActive(true);
    setShellInert(true);
    applyScrollLock(true);

    const progressEl = progressFillRef.current;
    const svg = logoSvgRef.current;

    const tl = gsap.timeline({
      onComplete: () => {
        if (!cancelled) runExit();
      },
    });

    if (svg) {
      const gearRotor = svg.querySelector<SVGGElement>('[data-layer="gear-rotor"]');
      const nodes = svg.querySelectorAll<SVGCircleElement>('[data-layer="circuit-node"]');
      const glow = svg.querySelector<SVGGElement>('[data-layer="glow"]');

      if (logoWrapRef.current) {
        tl.fromTo(
          logoWrapRef.current,
          { opacity: 0.72, scale: 0.96 },
          { opacity: 1, scale: 1, duration: 0.42, ease: "power2.out" },
          0
        );
      }
      if (nodes.length > 0) {
        tl.fromTo(
          nodes,
          { scale: 0.75, opacity: 0.5, transformOrigin: "center center" },
          { scale: 1, opacity: 1, duration: 0.25, stagger: 0.04, ease: "power2.out" },
          0.05
        );
      }
      if (gearRotor) {
        tl.fromTo(
          gearRotor,
          { rotation: -24, svgOrigin: "652 550" },
          { rotation: 0, duration: 0.52, ease: "power2.out" },
          0.04
        );
      }
      if (glow) {
        tl.fromTo(glow, { opacity: 0.35 }, { opacity: 1, duration: 0.45 }, 0.1);
      }
    }

    if (progressEl) {
      tl.fromTo(
        progressEl,
        { scaleX: 0 },
        { scaleX: 1, duration: LINE_DURATION_SEC, ease: "power2.inOut" },
        0
      );
    }

    // Hard 2s failsafe so content is never blocked if any animation/paint stalls
    const failsafeTimer = window.setTimeout(() => {
      if (!cancelled) {
        tl.kill();
        finishAndUnmount();
      }
    }, FAILSAFE_MS);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        tl.kill();
        runExit();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      window.clearTimeout(failsafeTimer);
      window.removeEventListener("keydown", onKeyDown);
      tl.kill();
    };
  }, [applyScrollLock, finishAndUnmount, runExit, setPreloaderActive, setShellInert]);

  if (!mounted) return null;

  return (
    <div
      ref={rootRef}
      id="bc-preloader"
      role="status"
      aria-live="polite"
      aria-label="Loading"
      onClick={runExit}
      className="bc-preloader-root fixed inset-0 z-[9999] flex cursor-pointer items-center justify-center overflow-hidden bg-background text-text-primary select-none"
    >
      <span className="sr-only">Loading</span>

      {/* Token-driven workshop grid + subtle vignette (zero hardcoded light cream in dark mode) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="atelier-grid absolute inset-0 opacity-45" />
        <div
          className="film-grain-layer absolute inset-0"
          style={{
            opacity: "var(--grain-opacity)",
            mixBlendMode: "var(--grain-blend)" as React.CSSProperties["mixBlendMode"],
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, color-mix(in srgb, var(--accent) 8%, transparent) 0%, transparent 56%, color-mix(in srgb, var(--background) 96%, transparent) 100%)",
          }}
        />
      </div>

      {/* Centered Emblem + Theme-Token Progress Line */}
      <div
        ref={stageRef}
        className="relative z-10 flex flex-col items-center justify-center px-6"
      >
        <div
          ref={logoWrapRef}
          className="relative flex items-center justify-center"
          style={{ width: "clamp(112px, 18vmin, 176px)" }}
        >
          <BrandLogo
            variant="full"
            animated
            decorative
            idPrefix="preloader"
            svgRef={logoSvgRef}
            className="h-auto w-full"
          />
        </div>

        {/* Gradient progress line strictly powered by CSS theme tokens */}
        <div
          aria-hidden="true"
          className="mt-5 h-[2px] overflow-hidden rounded-full bg-border"
          style={{ width: "clamp(132px, 22vmin, 220px)" }}
        >
          <div
            ref={progressFillRef}
            className="h-full w-full origin-left"
            style={{
              transform: "scaleX(0)",
              backgroundImage:
                "linear-gradient(90deg, var(--accent) 0%, var(--accent-hover) 52%, var(--accent-secondary) 100%)",
            }}
          />
        </div>
      </div>
    </div>
  );
}
