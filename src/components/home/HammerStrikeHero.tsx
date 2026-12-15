"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Hammer, RotateCcw } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { triggerForgeSparkBurst } from "@/components/cinematic/AmbientAtelierCanvas";
import { HudCounter, LineMaskReveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Magnetic } from "@/components/ui/Magnetic";
import {
  playForgeStrikeSound,
  playTransitionWhoosh,
  playUiTickSound,
} from "@/lib/audio/forge-audio";

const INTRO_SEEN_KEY = "buildclub-hammer-intro-v2";

interface HammerStrikeHeroProps {
  openEventsCount: number;
  projectsCount: number;
  hasReferenceHammer?: boolean;
}

/**
 * Photorealistic Hammer-Strike Opening Sequence (max 5.0s, plays once per session,
 * skippable via Skip button or Esc, jumps straight to final settled frame on REDUCE FX).
 */
export function HammerStrikeHero({
  openEventsCount,
  projectsCount,
  hasReferenceHammer = false,
}: HammerStrikeHeroProps) {
  const { reduceEffects, soundEnabled, setLetterbox } = useCinematic();

  const sectionRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<"playing" | "settled">("settled");
  const [cracksIntensity, setCracksIntensity] = useState(1);
  const [flashOpacity, setFlashOpacity] = useState(0);
  const [forgeReveal, setForgeReveal] = useState(1);
  const [replayNonce, setReplayNonce] = useState(0);

  const soundRef = useRef(soundEnabled);
  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  const skipIntro = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    }
    setPhase("settled");
    setCracksIntensity(0.75);
    setFlashOpacity(0);
    setForgeReveal(1);
    setLetterbox(false);
  }, [setLetterbox]);

  // Trigger session intro once (or replay when requested), skipping cleanly under reduceEffects
  useEffect(() => {
    if (reduceEffects) {
      const id = requestAnimationFrame(() => skipIntro());
      return () => cancelAnimationFrame(id);
    }

    const alreadySeen =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1" &&
      replayNonce === 0;

    if (alreadySeen) {
      const id = requestAnimationFrame(() => skipIntro());
      return () => cancelAnimationFrame(id);
    }

    const canvas = canvasRef.current;
    const ctx = canvas ? canvas.getContext("2d") : null;
    if (!canvas || !ctx) {
      const id = requestAnimationFrame(() => skipIntro());
      return () => cancelAnimationFrame(id);
    }

    const sectionEl = sectionRef.current;
    let rafId = 0;
    let impactFired = false;
    let audioWhooshFired = false;
    const start = performance.now();
    const TOTAL_MS = 4800;

    // Optional reference image loaded only when present on disk
    let refImg: HTMLImageElement | null = null;
    if (hasReferenceHammer) {
      const img = new window.Image();
      img.src = "/reference/hammer.png";
      refImg = img;
    }

    const startId = requestAnimationFrame(() => {
      setPhase("playing");
      setForgeReveal(0);
      setCracksIntensity(0.12);
      setLetterbox(true);
    });

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") skipIntro();
    };
    window.addEventListener("keydown", onEsc);

    const drawHammerFrame = (tSec: number, w: number, h: number) => {
      ctx.clearRect(0, 0, w, h);

      // Anchor point over the anvil plate on desktop right, centered on mobile
      const isDesktop = w >= 1024;
      const anvilX = isDesktop ? w * 0.67 : w * 0.5;
      const anvilY = isDesktop ? h * 0.62 : h * 0.68;

      // Keyframes:
      // 0.0 - 0.9s : Workshop fades in, hammer hovers outside/back
      // 0.9 - 2.15s: Hammer rises upward with anticipation (K1 -> K2)
      // 2.15 - 2.45s: High-velocity swing down onto plate with directional motion blur -> K3 IMPACT at 2.45s
      // 2.45 - 3.6s : Rebound + slow retreat upward as cracks glow
      let angle = -0.35;
      let liftOffset = 0;
      let alpha = 0;
      let blurAlpha = 0;

      if (tSec < 0.9) {
        const p = tSec / 0.9;
        alpha = p * 0.85;
        angle = -0.25 - p * 0.25;
        liftOffset = -30 * p;
      } else if (tSec < 2.15) {
        const p = (tSec - 0.9) / 1.25;
        const easeOut = 1 - Math.pow(1 - p, 3);
        alpha = 1;
        angle = -0.5 - easeOut * 0.82; // raised back in dramatic anticipation
        liftOffset = -30 - easeOut * 55;
      } else if (tSec < 2.45) {
        const p = (tSec - 2.15) / 0.3;
        const easeIn = p * p * p;
        alpha = 1;
        angle = -1.32 + easeIn * 1.38; // fast swing down to 0.06 strike angle
        liftOffset = -85 + easeIn * 85;
        blurAlpha = 0.45 * p;
      } else if (tSec < 3.45) {
        const p = (tSec - 2.45) / 1.0;
        const rebound = Math.sin(Math.min(1, p * 2.2) * Math.PI) * 0.18;
        angle = 0.06 - rebound - p * 0.42;
        alpha = Math.max(0, 1 - p * 1.15);
        liftOffset = -p * 65;
      } else {
        alpha = 0;
      }

      if (alpha <= 0.01) return;

      const scaleBase = Math.min(w, h) / 720;
      const drawHammerShape = (drawAlpha: number, angleOffset: number) => {
        ctx.save();
        ctx.globalAlpha = drawAlpha;
        ctx.translate(anvilX + 190 * scaleBase, anvilY + liftOffset);
        ctx.rotate(angle + angleOffset);
        ctx.scale(scaleBase, scaleBase);

        if (refImg && refImg.complete && refImg.naturalWidth > 0) {
          ctx.drawImage(refImg, -320, -190, 360, 240);
          ctx.restore();
          return;
        }

        // Photorealistically shaded Hickory Handle with grain + leather collar
        const handleGrad = ctx.createLinearGradient(-340, -14, -30, 18);
        handleGrad.addColorStop(0, "#2B1E14");
        handleGrad.addColorStop(0.45, "#5A3D28");
        handleGrad.addColorStop(0.75, "#3E291A");
        handleGrad.addColorStop(1, "#181412");
        ctx.fillStyle = handleGrad;
        ctx.beginPath();
        ctx.moveTo(-10, -11);
        ctx.quadraticCurveTo(-180, -18, -320, -10);
        ctx.lineTo(-320, 14);
        ctx.quadraticCurveTo(-180, 10, -10, 13);
        ctx.closePath();
        ctx.fill();

        // Warm copper collar ferrule near head
        const collarGrad = ctx.createLinearGradient(-35, -16, 15, 16);
        collarGrad.addColorStop(0, "#9E421B");
        collarGrad.addColorStop(0.5, "#FF8A4C");
        collarGrad.addColorStop(1, "#61260D");
        ctx.fillStyle = collarGrad;
        ctx.fillRect(-34, -16, 46, 32);

        // Heavy 4140 Machined Engineer's Steel Hammer Head
        ctx.save();
        ctx.translate(-225, -4);
        const steelGrad = ctx.createLinearGradient(-75, -110, 75, 110);
        steelGrad.addColorStop(0, "#505A57");
        steelGrad.addColorStop(0.32, "#BCC4BE");
        steelGrad.addColorStop(0.6, "#2A322F");
        steelGrad.addColorStop(1, "#101513");

        // Chamfered heavy octagonal head + peen
        ctx.fillStyle = steelGrad;
        ctx.beginPath();
        ctx.moveTo(-48, -98);
        ctx.lineTo(48, -98);
        ctx.lineTo(64, -70);
        ctx.lineTo(64, 82);
        ctx.lineTo(46, 102);
        ctx.lineTo(-46, 102);
        ctx.lineTo(-64, 82);
        ctx.lineTo(-64, -70);
        ctx.closePath();
        ctx.fill();

        // Copper-orange forged rim highlight along striking bevel
        ctx.strokeStyle = "rgba(255, 138, 76, 0.85)";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-46, 102);
        ctx.lineTo(46, 102);
        ctx.lineTo(64, 82);
        ctx.stroke();

        // White-hot striking face glow near impact
        if (tSec > 2.25 && tSec < 3.1) {
          const glow = Math.max(0, 1 - Math.abs(tSec - 2.48) * 1.8);
          ctx.fillStyle = `rgba(255, 150, 82, ${glow * 0.72})`;
          ctx.fillRect(-44, 88, 88, 16);
        }

        ctx.restore();
        ctx.restore();
      };

      if (blurAlpha > 0) {
        drawHammerShape(blurAlpha * 0.35, -0.14);
        drawHammerShape(blurAlpha * 0.55, -0.07);
      }
      drawHammerShape(alpha, 0);
    };

    const tick = (now: number) => {
      const elapsed = now - start;
      const tSec = elapsed / 1000;

      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const rect = canvas.getBoundingClientRect();
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      if (tSec > 0.9 && !audioWhooshFired) {
        audioWhooshFired = true;
        if (soundRef.current) playTransitionWhoosh(true);
      }

      // Impact moment at 2.45s
      if (tSec >= 2.45 && !impactFired) {
        impactFired = true;
        triggerForgeSparkBurst(1);
        setFlashOpacity(1);
        setCracksIntensity(1);
        if (soundRef.current) playForgeStrikeSound(true);
      }

      if (impactFired) {
        const since = Math.max(0, tSec - 2.45);
        setFlashOpacity(Math.exp(-since * 5.2));
        setCracksIntensity(0.7 + Math.exp(-since * 1.8) * 0.45);

        // Micro camera shake during 2.45s..2.85s
        if (sectionRef.current && since < 0.36) {
          const damp = (1 - since / 0.36) * 8;
          const sx = Math.sin(since * 75) * damp;
          const sy = Math.cos(since * 62) * damp * 0.7;
          sectionRef.current.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        } else if (sectionRef.current) {
          sectionRef.current.style.transform = "";
        }

        // Title & CTAs forge reveal (2.6s -> 4.2s)
        const textProgress = Math.min(1, Math.max(0, (tSec - 2.55) / 1.15));
        setForgeReveal(textProgress);
      }

      drawHammerFrame(tSec, canvas.width, canvas.height);

      if (elapsed < TOTAL_MS) {
        rafId = requestAnimationFrame(tick);
      } else {
        if (typeof window !== "undefined") {
          window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
        }
        if (sectionRef.current) sectionRef.current.style.transform = "";
        setFlashOpacity(0);
        setForgeReveal(1);
        setCracksIntensity(0.75);
        setLetterbox(false);
        setPhase("settled");
      }
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(startId);
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", onEsc);
      setLetterbox(false);
      if (sectionEl) sectionEl.style.transform = "";
    };
  }, [reduceEffects, replayNonce, hasReferenceHammer, setLetterbox, skipIntro]);

  // Scroll parallax & progressive vignette darkening on settled hero backdrop
  useEffect(() => {
    if (reduceEffects || !sectionRef.current || !backdropRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.to(backdropRef.current, {
        yPercent: 16,
        scale: 1.08,
        ease: "none",
        scrollTrigger: {
          trigger: sectionRef.current,
          start: "top top",
          end: "bottom top",
          scrub: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, [reduceEffects]);

  const handleReplay = () => {
    playUiTickSound(soundEnabled);
    setReplayNonce((n) => n + 1);
  };

  return (
    <section
      ref={sectionRef}
      className="relative min-h-[760px] overflow-hidden border-b border-border lg:min-h-[840px]"
    >
      {/* Full-Bleed Anvil & Workshop Forged Stage */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 will-change-transform"
      >
        <CinematicImage
          src="/images/og-forge-film.webp"
          alt="Forged steel anvil and glowing copper induction coil"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[70%_center] opacity-75"
        />
        <CinematicImage
          src="/images/hero-workshop.webp"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-35 mix-blend-lighten"
        />
        {/* Crisp readability scrim on the left, open warm anvil depth on the right */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, rgba(11,15,14,0.95) 0%, rgba(11,15,14,0.84) 44%, rgba(11,15,14,0.42) 76%, rgba(11,15,14,0.72) 100%)",
          }}
        />
        <div className="atelier-grid absolute inset-0 opacity-50" />
      </div>

      {/* Glowing Cracked Blueprint Circuit Plate Overlay */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1200 720"
        fill="none"
        className="pointer-events-none absolute inset-0 z-[2] h-full w-full opacity-90"
        style={{ opacity: cracksIntensity }}
      >
        <defs>
          <radialGradient id="strike-glow" cx="68%" cy="62%" r="42%">
            <stop offset="0%" stopColor="#FF8A4C" stopOpacity="0.45" />
            <stop offset="45%" stopColor="#E0652F" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#0B0F0E" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="816" cy="446" r="340" fill="url(#strike-glow)" />
        {/* Cracked Circuit Fracture Lines Forming Hex Blueprint Core */}
        <path
          d="M816 330 L912 386 V498 L816 554 L720 498 V386 Z"
          stroke="#E0652F"
          strokeWidth="1.8"
          strokeOpacity="0.65"
        />
        <path
          d="M816 446 L610 345 L460 345 M816 446 L985 280 L1140 280 M816 446 L1040 535 M816 446 L650 610"
          stroke="#FF8A4C"
          strokeWidth="1.4"
          strokeDasharray="8 6"
          strokeOpacity="0.58"
        />
        <circle cx="816" cy="446" r="10" fill="#C6F24E" fillOpacity="0.7" />
      </svg>

      {/* Real-time Hammer Strike Sequence Canvas */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] h-full w-full"
      />

      {/* White-Hot Impact Bloom Flash */}
      {flashOpacity > 0.01 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-[8]"
          style={{
            opacity: flashOpacity,
            background:
              "radial-gradient(circle at 68% 60%, rgba(255,220,175,0.82) 0%, rgba(224,101,47,0.45) 35%, transparent 72%)",
          }}
        />
      )}

      {/* Top Skip Control During Intro */}
      {phase === "playing" && (
        <div className="absolute top-6 right-6 z-20">
          <button
            type="button"
            onClick={skipIntro}
            className="glass-metal rounded px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-widest text-accent-secondary transition-colors hover:border-accent hover:text-soft-white cursor-pointer"
          >
            SKIP INTRO [ESC]
          </button>
        </div>
      )}

      {/* Left Foreground Copy & Controls */}
      <div
        className="relative z-10 mx-auto flex min-h-[760px] max-w-[1440px] flex-col justify-center px-4 py-16 transition-opacity duration-500 sm:px-6 lg:min-h-[840px] lg:px-8"
        style={{ opacity: reduceEffects ? 1 : Math.max(0.18, forgeReveal) }}
      >
        <div className="flex max-w-2xl flex-col gap-6">
          <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] uppercase tracking-[0.22em] text-accent-secondary">
            <span className="h-2 w-2 rounded-full bg-accent-secondary shadow-[0_0_8px_#C6F24E]" />
            <span>ATELIER // THE FORGE STRIKE</span>
            {phase === "settled" && !reduceEffects && (
              <button
                type="button"
                onClick={handleReplay}
                className="ml-2 inline-flex items-center gap-1 rounded border border-border bg-obsidian/80 px-2 py-0.5 text-[10px] text-titanium transition-colors hover:border-accent hover:text-accent cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>REPLAY INTRO</span>
              </button>
            )}
          </div>

          <h1 className="font-display text-[52px] font-bold leading-[0.94] tracking-[-0.04em] text-soft-white sm:text-[72px] xl:text-[92px]">
            <LineMaskReveal delay={0.05}>
              <span>BUILD BEYOND</span>
            </LineMaskReveal>
            <LineMaskReveal delay={0.14}>
              <span className="copper-edge-text text-accent">THE BLUEPRINT.</span>
            </LineMaskReveal>
          </h1>

          <p className="font-display text-lg font-semibold tracking-tight text-titanium sm:text-2xl">
            Ideas don&apos;t build themselves. We do.
          </p>

          <p className="max-w-xl text-sm leading-relaxed text-titanium sm:text-base">
            A community of curious minds, creative thinkers and ambitious builders turning
            imagination into working hardware, software and experimental technology.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Magnetic>
              <ButtonLink href="/activities" variant="primary" size="lg">
                <Hammer className="h-4 w-4" aria-hidden="true" />
                <span>ENTER THE WORKSHOP</span>
              </ButtonLink>
            </Magnetic>
            <ButtonLink href="/join" variant="secondary" size="lg">
              <span>BECOME A MEMBER</span>
            </ButtonLink>
          </div>

          {/* Live HUD Counter Strip */}
          <div className="glass-metal grid max-w-lg grid-cols-3 gap-4 rounded-lg p-4">
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-text-muted">
                ACTIVE SESSIONS
              </span>
              <span className="font-mono text-lg font-semibold text-accent-secondary tabular-nums">
                <HudCounter value={openEventsCount} suffix="OPEN" />
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-text-muted">
                BUILDS ARCHIVED
              </span>
              <span className="font-mono text-lg font-semibold text-soft-white tabular-nums">
                <HudCounter value={projectsCount} suffix="RIGS" />
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase tracking-wider text-text-muted">
                COORDINATES
              </span>
              <span className="font-mono text-xs font-medium text-titanium tabular-nums">
                16.54° N, 81.52° E
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
