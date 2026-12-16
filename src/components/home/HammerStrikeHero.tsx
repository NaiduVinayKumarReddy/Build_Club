"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { Hammer } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { triggerForgeSparkBurst } from "@/components/cinematic/AmbientAtelierCanvas";
import { LineMaskReveal } from "@/components/motion/Reveal";
import { ButtonLink } from "@/components/ui/Button";
import { Magnetic } from "@/components/ui/Magnetic";

const INTRO_SEEN_KEY = "buildclub-hammer-intro-v5";

const KEYFRAMES = [
  "/images/hammer-k1.webp",
  "/images/hammer-k2.webp",
  "/images/hammer-k3.webp",
  "/images/hammer-k4.webp",
] as const;

interface HammerStrikeHeroProps {
  hasReferenceHammer?: boolean;
}

/**
 * STAGE 3 — Photorealistic "THE HAMMER STRIKE" (max 4.6s, plays once per session).
 * Strictly DOM-ref driven inside requestAnimationFrame -> ZERO React re-renders per frame!
 */
export function HammerStrikeHero({
  hasReferenceHammer = false,
}: HammerStrikeHeroProps) {
  const { reduceEffects, setLetterbox } = useCinematic();

  const sectionRef = useRef<HTMLElement>(null);
  const backdropRef = useRef<HTMLDivElement>(null);
  const k1Ref = useRef<HTMLDivElement>(null);
  const k2Ref = useRef<HTMLDivElement>(null);
  const k3Ref = useRef<HTMLDivElement>(null);
  const k4Ref = useRef<HTMLDivElement>(null);
  const flashRef = useRef<HTMLDivElement>(null);
  const copyRef = useRef<HTMLDivElement>(null);

  const [showIntroLayers, setShowIntroLayers] = useState(false);

  const applySettledStyles = useCallback(() => {
    if (sectionRef.current) sectionRef.current.style.transform = "";
    if (backdropRef.current) backdropRef.current.style.transform = "translate3d(0, 0, 0)";
    if (k4Ref.current) k4Ref.current.style.opacity = "1";
    if (k1Ref.current) k1Ref.current.style.opacity = "0";
    if (k2Ref.current) k2Ref.current.style.opacity = "0";
    if (k3Ref.current) k3Ref.current.style.opacity = "0";
    if (flashRef.current) flashRef.current.style.opacity = "0";
    if (copyRef.current) copyRef.current.style.opacity = "1";
  }, []);

  const skipIntro = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    }
    applySettledStyles();
    setShowIntroLayers(false);
    setLetterbox(false);
  }, [applySettledStyles, setLetterbox]);

  useEffect(() => {
    if (reduceEffects) return;

    const alreadySeen =
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(INTRO_SEEN_KEY) === "1";

    if (alreadySeen) return;

    // Warm preload K1..K4 cleanly
    KEYFRAMES.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
    if (hasReferenceHammer) {
      const ref = new window.Image();
      ref.src = "/reference/hammer.png";
    }

    const sectionEl = sectionRef.current;
    let rafId = 0;
    let impactFired = false;
    const start = performance.now();
    const TOTAL_MS = 4400;

    const startId = requestAnimationFrame(() => {
      setShowIntroLayers(true);
      setLetterbox(true);
    });

    const onEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") skipIntro();
    };
    window.addEventListener("keydown", onEsc);

    const tick = (now: number) => {
      const elapsed = now - start;
      const tSec = elapsed / 1000;

      let w1 = 0;
      let w2 = 0;
      let w3 = 0;
      let w4 = 0;
      let yShift = 0;

      if (tSec < 1.05) {
        w1 = 1;
        yShift = -1.5 + (tSec / 1.05) * 0.6;
      } else if (tSec < 2.0) {
        const p = (tSec - 1.05) / 0.95;
        w1 = Math.max(0, 1 - p * 1.4);
        w2 = Math.min(1, p * 1.4);
        yShift = -0.9 + p * 0.9;
      } else if (tSec < 2.45) {
        const p = (tSec - 2.0) / 0.45;
        w2 = Math.max(0, 1 - p * 1.8);
        w3 = Math.min(1, p * 1.8);
        if (tSec >= 2.18 && !impactFired) {
          impactFired = true;
          triggerForgeSparkBurst(1);
        }
      } else {
        const p = Math.min(1, (tSec - 2.45) / 1.35);
        w3 = Math.max(0, 1 - p);
        w4 = p;
      }

      if (backdropRef.current) {
        backdropRef.current.style.transform = `translate3d(0, ${yShift.toFixed(2)}%, 0)`;
      }
      if (k1Ref.current) k1Ref.current.style.opacity = String(w1);
      if (k2Ref.current) k2Ref.current.style.opacity = String(w2);
      if (k3Ref.current) k3Ref.current.style.opacity = String(w3);
      if (k4Ref.current) k4Ref.current.style.opacity = String(w4);

      if (impactFired) {
        const since = Math.max(0, tSec - 2.18);
        if (flashRef.current) {
          flashRef.current.style.opacity = String(Math.exp(-since * 5.8));
        }

        if (sectionEl && since < 0.18) {
          const damp = (1 - since / 0.18) * 7.5;
          const sx = Math.sin(since * 88) * damp;
          const sy = Math.cos(since * 74) * damp * 0.65;
          sectionEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0)`;
        } else if (sectionEl) {
          sectionEl.style.transform = "";
        }

        if (copyRef.current) {
          const reveal = Math.min(1, Math.max(0.25, (tSec - 2.25) / 1.1));
          copyRef.current.style.opacity = String(reveal);
        }
      } else if (copyRef.current) {
        copyRef.current.style.opacity = "0.25";
      }

      if (elapsed < TOTAL_MS) {
        rafId = requestAnimationFrame(tick);
      } else {
        skipIntro();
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
  }, [reduceEffects, hasReferenceHammer, setLetterbox, skipIntro]);

  // Lazy-load GSAP ScrollTrigger ONLY for smooth scroll parallax
  useEffect(() => {
    if (reduceEffects || !sectionRef.current || !backdropRef.current) return;
    let ctx: { revert: () => void } | null = null;
    let cancelled = false;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current || !backdropRef.current) return;
        gsap.registerPlugin(ScrollTrigger);
        ctx = gsap.context(() => {
          gsap.to(backdropRef.current, {
            yPercent: 14,
            scale: 1.07,
            ease: "none",
            scrollTrigger: {
              trigger: sectionRef.current,
              start: "top top",
              end: "bottom top",
              scrub: true,
            },
          });
        }, sectionRef);
      }
    );

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [reduceEffects]);

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-[calc(100svh-64px)] items-center overflow-hidden border-b border-border py-[clamp(16px,3vh,40px)] lg:min-h-[calc(100svh-72px)]"
    >
      {/* Full-Bleed Photorealistic Hammer Strike Sequence Stage */}
      <div
        ref={backdropRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0"
      >
        <div ref={k4Ref} className="absolute inset-0">
          <CinematicImage
            src="/images/hammer-k4.webp"
            alt="Forged steel engineer's hammer resting on glowing cracked steel anvil"
            fill
            priority
            sizes="100vw"
            className="object-cover object-[70%_center]"
          />
        </div>

        {showIntroLayers && (
          <>
            <div ref={k1Ref} className="absolute inset-0 opacity-0">
              <CinematicImage
                src="/images/hammer-k1.webp"
                alt=""
                fill
                sizes="100vw"
                className="object-cover object-[70%_center]"
              />
            </div>
            <div ref={k2Ref} className="absolute inset-0 opacity-0">
              <CinematicImage
                src="/images/hammer-k2.webp"
                alt=""
                fill
                sizes="100vw"
                className="object-cover object-[70%_center]"
              />
            </div>
            <div ref={k3Ref} className="absolute inset-0 opacity-0">
              <CinematicImage
                src="/images/hammer-k3.webp"
                alt=""
                fill
                sizes="100vw"
                className="object-cover object-[70%_center]"
              />
            </div>
          </>
        )}

        {/* Crisp Directional Readability Gradient Scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(96deg, rgba(11,15,14,0.95) 0%, rgba(11,15,14,0.82) 44%, rgba(11,15,14,0.34) 76%, rgba(11,15,14,0.72) 100%)",
          }}
        />
      </div>

      {/* White-Hot Impact Bloom Flash */}
      <div
        ref={flashRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[8] opacity-0"
        style={{
          background:
            "radial-gradient(circle at 65% 66%, rgba(255,224,185,0.85) 0%, rgba(224,101,47,0.45) 34%, transparent 70%)",
        }}
      />

      {/* Bottom-Center Subtle Skip Link During Intro Only */}
      {showIntroLayers && (
        <div className="absolute bottom-5 left-1/2 z-20 -translate-x-1/2">
          <button
            type="button"
            onClick={skipIntro}
            className="rounded px-3 py-1 font-mono text-[11px] tracking-widest text-titanium/70 transition-colors hover:text-soft-white cursor-pointer"
          >
            Skip
          </button>
        </div>
      )}

      {/* Foreground Left Copy Block */}
      <div
        ref={copyRef}
        className="relative z-10 mx-auto w-full max-w-[1360px] px-[clamp(16px,4vw,48px)]"
      >
        <div className="flex max-w-2xl flex-col items-start">
          <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-secondary">
            ATELIER // THE FORGE STRIKE
          </p>

          <h1 className="mt-3 font-display text-[clamp(44px,6.8vw,108px)] font-bold leading-[0.94] tracking-[-0.04em] text-soft-white [text-wrap:balance]">
            <LineMaskReveal delay={0.04}>
              <span>BUILD BEYOND</span>
            </LineMaskReveal>
            <LineMaskReveal delay={0.12}>
              <span className="copper-edge-text text-accent">THE BLUEPRINT.</span>
            </LineMaskReveal>
          </h1>

          <p className="mt-4 font-display text-lg font-semibold tracking-tight text-titanium sm:text-2xl">
            Ideas don&apos;t build themselves. We do.
          </p>

          <p className="mt-3 max-w-xl text-[clamp(15px,1.15vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
            A community of curious minds, creative thinkers and ambitious builders turning
            imagination into working hardware, software and experimental technology.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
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
        </div>
      </div>
    </section>
  );
}
