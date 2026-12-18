"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCinematic } from "@/components/cinematic/CinematicProvider";

const HARD_CAP_MS = 4000;
const MIN_SEQUENCE_MS = 1200;

const EMBER_SEEDS = [
  { left: "18%", top: "74%", size: 3, delay: "0s", dur: "3.2s" },
  { left: "32%", top: "68%", size: 2, delay: "0.4s", dur: "2.8s" },
  { left: "44%", top: "80%", size: 3.5, delay: "0.9s", dur: "3.6s" },
  { left: "58%", top: "76%", size: 2.5, delay: "0.2s", dur: "3.1s" },
  { left: "69%", top: "72%", size: 3, delay: "0.7s", dur: "2.9s" },
  { left: "78%", top: "78%", size: 2, delay: "1.1s", dur: "3.4s" },
  { left: "26%", top: "58%", size: 2, delay: "0.6s", dur: "3.5s" },
  { left: "63%", top: "60%", size: 2.5, delay: "0.3s", dur: "2.7s" },
] as const;

export function Preloader() {
  const { setPreloaderActive, notifyNavbarDock, setScrollLocked } = useCinematic();
  const [mounted, setMounted] = useState(true);

  const rootRef = useRef<HTMLDivElement>(null);
  const topCurtainRef = useRef<HTMLDivElement>(null);
  const bottomCurtainRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const logoWrapRef = useRef<HTMLDivElement>(null);
  const logoSvgRef = useRef<SVGSVGElement>(null);
  const progressFillRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLDivElement>(null);
  const sparkRef = useRef<HTMLDivElement>(null);
  const shockwaveRef = useRef<HTMLDivElement>(null);

  const exitingRef = useRef(false);
  const unmountedRef = useRef(false);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);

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
    setShellInert(false);
    applyScrollLock(false);
    setPreloaderActive(false);
    notifyNavbarDock();
    window.dispatchEvent(new CustomEvent("buildclub:loader-docked"));
    setMounted(false);
  }, [applyScrollLock, notifyNavbarDock, setPreloaderActive, setShellInert]);

  const runExit = useCallback(
    (reduced: boolean) => {
      if (exitingRef.current || unmountedRef.current) return;
      exitingRef.current = true;
      timelineRef.current?.kill();

      // Immediately unlock shell & scroll so interaction is never trapped
      setShellInert(false);
      applyScrollLock(false);

      if (reduced) {
        gsap.to(rootRef.current, {
          opacity: 0,
          duration: 0.3,
          ease: "power2.out",
          onComplete: finishAndUnmount,
        });
        return;
      }

      const logoEl = logoWrapRef.current;
      const dockEl = document.querySelector<HTMLElement>("[data-navbar-logo-dock]");

      const exitTl = gsap.timeline({
        onComplete: finishAndUnmount,
      });

      if (chromeRef.current) {
        exitTl.to(
          chromeRef.current,
          { opacity: 0, duration: 0.24, ease: "power2.out" },
          0
        );
      }

      // Split-iris wipe: top and bottom curtains part vertically
      if (topCurtainRef.current && bottomCurtainRef.current) {
        exitTl.to(
          topCurtainRef.current,
          { yPercent: -104, duration: 0.56, ease: "power4.inOut" },
          0.04
        );
        exitTl.to(
          bottomCurtainRef.current,
          { yPercent: 104, duration: 0.56, ease: "power4.inOut" },
          0.04
        );
      }

      // Shared-element FLIP flight to navbar logo dock
      if (logoEl && dockEl) {
        const fromRect = logoEl.getBoundingClientRect();
        const toRect = dockEl.getBoundingClientRect();
        if (fromRect.width > 0 && toRect.width > 0) {
          const fromCx = fromRect.left + fromRect.width / 2;
          const fromCy = fromRect.top + fromRect.height / 2;
          const toCx = toRect.left + toRect.width / 2;
          const toCy = toRect.top + toRect.height / 2;
          const scale = toRect.width / fromRect.width;

          exitTl.to(
            logoEl,
            {
              x: toCx - fromCx,
              y: toCy - fromCy,
              scale,
              duration: 0.56,
              ease: "power3.inOut",
            },
            0.02
          );
          return;
        }
      }

      if (logoEl) {
        exitTl.to(
          logoEl,
          { scale: 0.72, opacity: 0, duration: 0.48, ease: "power3.inOut" },
          0.04
        );
      }
    },
    [applyScrollLock, finishAndUnmount, setShellInert]
  );

  // Prepare SVG layers before paint on hydration to prevent 1-frame flash
  useLayoutEffect(() => {
    rootRef.current?.classList.add("bc-preloader-hydrated");
    const svg = logoSvgRef.current;
    if (!svg) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const traces = svg.querySelectorAll<SVGPathElement>('[data-layer="circuit-trace"]');
    const nodes = svg.querySelectorAll<SVGCircleElement>('[data-layer="circuit-node"]');
    const gear = svg.querySelector<SVGGElement>('[data-layer="gear"]');
    const gearRotor = svg.querySelector<SVGGElement>('[data-layer="gear-rotor"]');
    const mark = svg.querySelector<SVGGElement>('[data-layer="mark"]');
    const markEdges = svg.querySelector<SVGGElement>('[data-layer="mark-edges"]');
    const facet = svg.querySelector<SVGGElement>('[data-layer="mark-facet"]');
    const orbitMain = svg.querySelector<SVGPathElement>('[data-layer="orbit-main"]');
    const orbitArcs = svg.querySelectorAll<SVGElement>(
      '[data-layer="orbit-arc"], [data-layer="orbit-highlight"]'
    );
    const orbitSweep = svg.querySelector<SVGPathElement>('[data-layer="orbit-sweep"]');
    const glow = svg.querySelector<SVGGElement>('[data-layer="glow"]');

    gsap.set(traces, { strokeDasharray: 100, strokeDashoffset: 100, opacity: 0.95 });
    gsap.set(nodes, { scale: 0, opacity: 0, transformOrigin: "center center" });
    gsap.set(gear, { opacity: 0 });
    gsap.set(gearRotor, { rotation: -150, svgOrigin: "652 550" });
    gsap.set(mark, { opacity: 0, scale: 0.96, transformOrigin: "center center" });
    gsap.set(markEdges, { opacity: 0 });
    gsap.set(facet, { opacity: 0, scale: 0.9, transformOrigin: "center center" });
    gsap.set(orbitMain, { opacity: 0 });
    gsap.set(orbitArcs, { opacity: 0 });
    gsap.set(orbitSweep, { strokeDasharray: 100, strokeDashoffset: 100, opacity: 0 });
    gsap.set(glow, { opacity: 0 });
  }, []);

  // Run boot sequence strictly once per full page load
  useEffect(() => {
    const startTime = performance.now();
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setPreloaderActive(true);
    setShellInert(true);
    applyScrollLock(true);

    let realProgress = 0.12;
    let assetsReady = false;
    let sequenceComplete = false;
    let breathingTween: gsap.core.Tween | null = null;
    let cleanedUp = false;

    const updateProgressBar = (value: number) => {
      realProgress = Math.max(realProgress, Math.min(1, value));
      if (progressFillRef.current) {
        gsap.to(progressFillRef.current, {
          scaleX: realProgress,
          duration: 0.25,
          ease: "power2.out",
          overwrite: "auto",
        });
      }
    };

    const tryCompleteExit = () => {
      if (cleanedUp || exitingRef.current) return;
      if (!assetsReady || !sequenceComplete) return;

      const elapsed = performance.now() - startTime;
      const remainingMin = Math.max(0, MIN_SEQUENCE_MS - elapsed);
      window.setTimeout(() => {
        if (!cleanedUp) runExit(reduced);
      }, remainingMin);
    };

    let fontsDone = false;
    let docDone = document.readyState === "complete";
    let imagesDone = false;

    const recomputeProgress = () => {
      const score =
        0.15 +
        (fontsDone ? 0.3 : 0) +
        (docDone ? 0.3 : 0) +
        (imagesDone ? 0.25 : 0);
      updateProgressBar(score);
      if (fontsDone && docDone && imagesDone) {
        assetsReady = true;
        breathingTween?.kill();
        if (sequenceComplete) {
          tryCompleteExit();
        } else if (timelineRef.current) {
          timelineRef.current.timeScale(1.35);
        }
      }
    };

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => {
        if (cleanedUp) return;
        fontsDone = true;
        recomputeProgress();
      });
    } else {
      fontsDone = true;
    }

    const onWindowLoad = () => {
      if (cleanedUp) return;
      docDone = true;
      recomputeProgress();
    };
    if (!docDone) {
      window.addEventListener("load", onWindowLoad, { once: true });
    }

    const criticalImgs = Array.from(
      document.querySelectorAll<HTMLImageElement>(
        "main img[loading='eager'], section:first-of-type img"
      )
    ).filter((img) => window.getComputedStyle(img).display !== "none");

    if (criticalImgs.length === 0) {
      imagesDone = true;
    } else {
      let pending = 0;
      const onImgDone = () => {
        pending -= 1;
        if (pending <= 0 && !cleanedUp) {
          imagesDone = true;
          recomputeProgress();
        }
      };
      criticalImgs.forEach((img) => {
        if (img.complete) return;
        pending += 1;
        img.addEventListener("load", onImgDone, { once: true });
        img.addEventListener("error", onImgDone, { once: true });
      });
      if (pending === 0) imagesDone = true;
    }
    recomputeProgress();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") runExit(reduced);
    };
    window.addEventListener("keydown", onKeyDown);

    const hardCapTimer = window.setTimeout(() => {
      if (!cleanedUp) runExit(reduced);
    }, HARD_CAP_MS);

    if (reduced) {
      gsap.fromTo(
        logoWrapRef.current,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 0.4,
          ease: "power2.out",
          onComplete: () => {
            sequenceComplete = true;
            if (assetsReady) {
              runExit(true);
            } else {
              window.setTimeout(() => {
                if (!cleanedUp) runExit(true);
              }, 400);
            }
          },
        }
      );
    } else if (logoSvgRef.current) {
      const svg = logoSvgRef.current;
      const traces = svg.querySelectorAll<SVGPathElement>('[data-layer="circuit-trace"]');
      const nodes = svg.querySelectorAll<SVGCircleElement>('[data-layer="circuit-node"]');
      const gear = svg.querySelector<SVGGElement>('[data-layer="gear"]');
      const gearRotor = svg.querySelector<SVGGElement>('[data-layer="gear-rotor"]');
      const mark = svg.querySelector<SVGGElement>('[data-layer="mark"]');
      const markEdges = svg.querySelector<SVGGElement>('[data-layer="mark-edges"]');
      const facet = svg.querySelector<SVGGElement>('[data-layer="mark-facet"]');
      const orbitMain = svg.querySelector<SVGPathElement>('[data-layer="orbit-main"]');
      const orbitArcs = svg.querySelectorAll<SVGElement>(
        '[data-layer="orbit-arc"], [data-layer="orbit-highlight"]'
      );
      const orbitSweep = svg.querySelector<SVGPathElement>('[data-layer="orbit-sweep"]');
      const glow = svg.querySelector<SVGGElement>('[data-layer="glow"]');

      const tl = gsap.timeline({
        onComplete: () => {
          sequenceComplete = true;
          if (assetsReady) {
            tryCompleteExit();
          } else if (progressFillRef.current) {
            breathingTween = gsap.to(progressFillRef.current, {
              opacity: 0.45,
              duration: 0.55,
              yoyo: true,
              repeat: -1,
              ease: "sine.inOut",
            });
          }
        },
      });
      timelineRef.current = tl;

      // 1. 0.0–0.5s: Circuit traces draw in + lime ring nodes pop sequentially
      tl.to(
        traces,
        {
          strokeDashoffset: 0,
          duration: 0.42,
          stagger: 0.06,
          ease: "power2.out",
        },
        0
      );
      tl.to(
        nodes,
        {
          scale: 1.22,
          opacity: 1,
          duration: 0.16,
          stagger: 0.05,
          ease: "back.out(2.2)",
        },
        0.12
      ).to(
        nodes,
        {
          scale: 1,
          duration: 0.18,
          stagger: 0.05,
          ease: "power2.out",
        },
        0.28
      );

      // 2. 0.5–1.0s: Gear fades in and spins up into mesh + copper spark
      tl.to(gear, { opacity: 1, duration: 0.25, ease: "power2.out" }, 0.48);
      tl.to(
        gearRotor,
        {
          rotation: 0,
          duration: 0.55,
          ease: "power3.inOut",
        },
        0.5
      );
      if (sparkRef.current) {
        tl.fromTo(
          sparkRef.current,
          { scale: 0.2, opacity: 0 },
          { scale: 1.35, opacity: 1, duration: 0.14, ease: "power2.out" },
          0.9
        ).to(
          sparkRef.current,
          { scale: 0.4, opacity: 0, duration: 0.22, ease: "power2.in" },
          1.04
        );
      }

      // 3. 1.0–1.5s: Letter mark ignites, copper edge trace, facet sweep & anamorphic flare
      tl.to(
        mark,
        { opacity: 1, scale: 1, duration: 0.34, ease: "power3.out" },
        0.96
      );
      tl.to(markEdges, { opacity: 0.95, duration: 0.18, ease: "power2.out" }, 1.0).to(
        markEdges,
        { opacity: 0, duration: 0.32, ease: "power2.in" },
        1.2
      );
      tl.fromTo(
        facet,
        { opacity: 0, scale: 0.88 },
        { opacity: 1, scale: 1, duration: 0.35, ease: "expo.out" },
        1.08
      );
      if (flareRef.current) {
        tl.fromTo(
          flareRef.current,
          { scaleX: 0.08, opacity: 0 },
          { scaleX: 1.15, opacity: 0.9, duration: 0.22, ease: "power3.out" },
          1.16
        ).to(
          flareRef.current,
          { scaleX: 1.5, opacity: 0, duration: 0.28, ease: "power2.in" },
          1.38
        );
      }

      // 4. 1.3–1.9s: Orbit swoosh sweeps around with glowing comet trail + shockwave ring
      tl.to(
        orbitSweep,
        { opacity: 0.95, duration: 0.12, ease: "power1.out" },
        1.28
      )
        .to(
          orbitSweep,
          { strokeDashoffset: 0, duration: 0.56, ease: "power2.inOut" },
          1.3
        )
        .to(
          orbitSweep,
          { opacity: 0, duration: 0.24, ease: "power2.out" },
          1.72
        );

      tl.to(orbitMain, { opacity: 1, duration: 0.38, ease: "power2.out" }, 1.48);
      tl.to(
        orbitArcs,
        { opacity: 0.82, duration: 0.32, stagger: 0.04, ease: "power2.out" },
        1.58
      );
      tl.to(glow, { opacity: 1, duration: 0.4, ease: "power2.out" }, 1.55);

      if (shockwaveRef.current) {
        tl.fromTo(
          shockwaveRef.current,
          { scale: 0.55, opacity: 0 },
          { scale: 1.65, opacity: 0.65, duration: 0.24, ease: "power2.out" },
          1.8
        ).to(
          shockwaveRef.current,
          { scale: 2.05, opacity: 0, duration: 0.26, ease: "power2.out" },
          2.02
        );
      }
    }

    return () => {
      cleanedUp = true;
      window.clearTimeout(hardCapTimer);
      window.removeEventListener("load", onWindowLoad);
      window.removeEventListener("keydown", onKeyDown);
      timelineRef.current?.kill();
      breathingTween?.kill();
      setShellInert(false);
      applyScrollLock(false);
      setPreloaderActive(false);
    };
  }, [applyScrollLock, runExit, setPreloaderActive, setShellInert]);

  if (!mounted) return null;

  return (
    <div
      ref={rootRef}
      id="bc-preloader"
      role="status"
      aria-live="polite"
      aria-label="Loading"
      onClick={() =>
        runExit(window.matchMedia("(prefers-reduced-motion: reduce)").matches)
      }
      className="bc-preloader-root fixed inset-0 z-[9999] flex cursor-pointer items-center justify-center overflow-hidden select-none"
    >
      <span className="sr-only">Loading</span>

      {/* Split-iris wipe curtains (#0B0F0E) */}
      <div
        ref={topCurtainRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-[#0B0F0E]"
      />
      <div
        ref={bottomCurtainRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-[#0B0F0E]"
      />

      {/* Atmospheric Stage Chrome */}
      <div ref={chromeRef} aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="atelier-grid absolute inset-0 opacity-45" />
        <div className="film-grain-layer absolute inset-0 opacity-45 mix-blend-overlay" />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(circle at 50% 48%, rgba(224,101,47,0.08) 0%, rgba(11,15,14,0.65) 55%, rgba(11,15,14,0.96) 100%)",
          }}
        />
        {EMBER_SEEDS.map((e, i) => (
          <span
            key={i}
            className="bc-preloader-ember absolute rounded-full bg-[#FF8A4C]"
            style={{
              left: e.left,
              top: e.top,
              width: `${e.size}px`,
              height: `${e.size}px`,
              animationDelay: e.delay,
              animationDuration: e.dur,
            }}
          />
        ))}
      </div>

      {/* Centered Ignition Stage */}
      <div className="relative z-10 flex flex-col items-center justify-center">
        <div
          ref={shockwaveRef}
          aria-hidden="true"
          className="pointer-events-none absolute h-44 w-44 rounded-full border border-[#FF8A4C]/70 opacity-0"
        />

        <div
          ref={logoWrapRef}
          className="relative flex items-center justify-center"
          style={{ width: "clamp(140px, 22vmin, 260px)" }}
        >
          <BrandLogo
            variant="full"
            animated
            decorative
            idPrefix="preloader"
            svgRef={logoSvgRef}
            className="h-auto w-full"
          />

          <div
            ref={sparkRef}
            aria-hidden="true"
            className="pointer-events-none absolute right-[24%] bottom-[26%] h-4 w-4 rounded-full opacity-0"
            style={{
              background:
                "radial-gradient(circle, #FFF3E0 0%, #FF8A4C 45%, transparent 75%)",
            }}
          />

          <div
            ref={flareRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-[45%] right-[-22%] left-[-22%] h-[2px] opacity-0"
            style={{
              background:
                "linear-gradient(90deg, transparent 0%, rgba(255,138,76,0.35) 24%, rgba(255,234,214,0.95) 50%, rgba(255,138,76,0.35) 76%, transparent 100%)",
            }}
          />
        </div>

        {/* Thin copper real-progress line under logo */}
        <div
          aria-hidden="true"
          className="mt-5 h-[2px] overflow-hidden rounded-full bg-[rgba(244,241,234,0.12)]"
          style={{ width: "clamp(112px, 18vmin, 200px)" }}
        >
          <div
            ref={progressFillRef}
            className="h-full w-full origin-left bg-gradient-to-r from-[#E0652F] via-[#FF8A4C] to-[#C6F24E]"
            style={{ transform: "scaleX(0.12)" }}
          />
        </div>
      </div>
    </div>
  );
}
