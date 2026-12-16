"use client";

import React, { useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Cpu } from "lucide-react";
import heroAssets from "./hero-assets.json";
import type { HeroPointerRef } from "./HeroMediaCanvas";
import "./bc-hero.css";

const HeroMediaCanvas = dynamic(
  () => import("./HeroMediaCanvas").then((m) => m.HeroMediaCanvas),
  { ssr: false }
);

const HeroOverlayCanvas = dynamic(
  () => import("./HeroOverlayCanvas").then((m) => m.HeroOverlayCanvas),
  { ssr: false }
);

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getReducedSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

interface HeroTier {
  isLowEnd: boolean;
  isMobile: boolean;
  allowPostprocessing: boolean;
  dprMax: number;
  particleScale: number;
}

function formatTimecode(seconds: number): string {
  const hrs = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const frames = String((seconds * 7) % 24).padStart(2, "0");
  return `${hrs}:${mins}:${secs}:${frames}`;
}

/**
 * Magnetic wrapper capped strictly at <= 12px pull on fine pointers.
 */
function HeroMagnetic({
  children,
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  disabled: boolean;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = Math.max(-12, Math.min(12, (e.clientX - (rect.left + rect.width / 2)) * 0.18));
    const dy = Math.max(-12, Math.min(12, (e.clientY - (rect.top + rect.height / 2)) * 0.18));
    setOffset({ x: dx, y: dy });
  };

  const onLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{
        transform: disabled
          ? undefined
          : `translate3d(${offset.x.toFixed(1)}px, ${offset.y.toFixed(1)}px, 0)`,
        transition:
          offset.x === 0 && offset.y === 0
            ? "transform 340ms cubic-bezier(0.16, 1, 0.3, 1)"
            : "transform 75ms linear",
      }}
      className={className}
    >
      {children}
    </div>
  );
}

export function RoboticsHero() {
  const reducedMotion = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    () => false
  );

  const sectionRef = useRef<HTMLElement>(null);
  const mediaWrapRef = useRef<HTMLDivElement>(null);
  const contentWrapRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const pointerRef = useRef<HeroPointerRef>({ x: 0, y: 0 });

  const [inView, setInView] = useState(true);
  const [tier, setTier] = useState<HeroTier>({
    isLowEnd: false,
    isMobile: false,
    allowPostprocessing: false,
    dprMax: 1.5,
    particleScale: 0.75,
  });

  const [telemetry, setTelemetry] = useState({
    temp: 42.7,
    latency: 12,
    rpm: 3480,
    battery: 87,
    devices: 128,
    tc: 412,
  });

  // Evaluate hardware / mobile degradation tier
  useEffect(() => {
    const evaluate = () => {
      const w = window.innerWidth;
      const isMobile = w < 768;
      const isTouch =
        window.matchMedia("(pointer: coarse)").matches ||
        navigator.maxTouchPoints > 0;
      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean };
      };
      const cores = navigator.hardwareConcurrency ?? 8;
      const memory = nav.deviceMemory ?? 8;
      const saveData = Boolean(nav.connection?.saveData);
      const isLowEnd =
        cores <= 4 ||
        memory <= 4 ||
        saveData ||
        (isTouch && isMobile);

      if (reducedMotion || isLowEnd) {
        setTier({
          isLowEnd: true,
          isMobile,
          allowPostprocessing: false,
          dprMax: 1.25,
          particleScale: 0.35,
        });
      } else {
        setTier({
          isLowEnd: false,
          isMobile,
          allowPostprocessing: true,
          dprMax: Math.min(window.devicePixelRatio || 1, 1.75),
          particleScale: isMobile ? 0.6 : 1,
        });
      }
    };

    evaluate();
    window.addEventListener("resize", evaluate, { passive: true });
    return () => window.removeEventListener("resize", evaluate);
  }, [reducedMotion]);

  // IntersectionObserver to pause off-screen R3F loop and background video
  useEffect(() => {
    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { rootMargin: "120px 0px", threshold: 0.01 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  // Video play/pause via IntersectionObserver
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (reducedMotion) {
      vid.pause();
      return;
    }
    if (inView) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  }, [inView, reducedMotion]);

  // Pointer tracking for 2-deg R3F drift & depth-parallax shader
  useEffect(() => {
    if (reducedMotion || tier.isLowEnd) return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerRef.current.x = (e.clientX / w) * 2 - 1;
      pointerRef.current.y = -((e.clientY / h) * 2 - 1);
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion, tier.isLowEnd]);

  // Live telemetry micro-updates every 1.6s
  useEffect(() => {
    if (reducedMotion) return;
    const id = window.setInterval(() => {
      setTelemetry((prev) => ({
        temp: Number((42.4 + ((prev.temp * 7 + 0.3) % 0.8)).toFixed(1)),
        latency: 11 + ((prev.latency + 1) % 4),
        rpm: 3450 + ((prev.rpm - 3450 + 25) % 90),
        battery: prev.battery > 85 ? prev.battery - 1 : 88,
        devices: 127 + ((prev.devices - 127 + 1) % 4),
        tc: prev.tc + 1,
      }));
    }, 1600);
    return () => window.clearInterval(id);
  }, [reducedMotion]);

  // GSAP load choreography + ScrollTrigger exit scrub
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          // Letterbox bars slide in
          if (topBarRef.current && bottomBarRef.current) {
            gsap.fromTo(
              topBarRef.current,
              { yPercent: -100, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out" }
            );
            gsap.fromTo(
              bottomBarRef.current,
              { yPercent: 100, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.9, ease: "expo.out" }
            );
          }

          // Media fades from black with scale 1.15 -> 1.08 over 1.6s (expo.out)
          if (mediaWrapRef.current) {
            gsap.fromTo(
              mediaWrapRef.current,
              { scale: 1.15, opacity: 0.25 },
              { scale: 1.08, opacity: 1, duration: 1.6, ease: "expo.out" }
            );
          }

          // Masked headline line-by-line reveal (110% -> 0, 80ms stagger, power3.out)
          const lines = [line1Ref.current, line2Ref.current].filter(Boolean);
          if (lines.length > 0) {
            gsap.fromTo(
              lines,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: 0.95,
                stagger: 0.08,
                ease: "power3.out",
              }
            );
          }

          // Scroll exit: media scales up & fades while content moves up slower
          if (mediaWrapRef.current) {
            gsap.to(mediaWrapRef.current, {
              scale: 1.18,
              opacity: 0.35,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });
          }

          if (contentWrapRef.current) {
            gsap.to(contentWrapRef.current, {
              yPercent: -10,
              ease: "none",
              scrollTrigger: {
                trigger: sectionRef.current,
                start: "top top",
                end: "bottom top",
                scrub: true,
              },
            });
          }
        }, sectionRef);
      }
    );

    return () => {
      cancelled = true;
      ctx?.revert();
    };
  }, [reducedMotion]);

  const hasVideo = Boolean(heroAssets.heroLoop) && !reducedMotion;
  const hasKeyframe = Boolean(heroAssets.heroKeyframe);
  const hasDepth = Boolean(heroAssets.heroKeyframe && heroAssets.heroDepth);

  const useDepthShader =
    !hasVideo && hasDepth && !tier.isLowEnd && !reducedMotion;
  const useKenBurns =
    !hasVideo && hasKeyframe && !useDepthShader && !reducedMotion;
  const useProceduralArm =
    !hasVideo && !hasKeyframe && !tier.isLowEnd && !reducedMotion;

  const posterSrc = heroAssets.heroKeyframe ?? "/images/hero-workshop.webp";

  return (
    <section
      ref={sectionRef}
      aria-label="BUILD CLUB Workshop Hero"
      className="bc-hero relative flex min-h-[calc(100svh-64px)] items-center overflow-hidden border-b border-border bg-[#07090B] py-[clamp(36px,5vh,64px)] lg:min-h-[calc(100svh-72px)]"
    >
      {/* LAYER 1: MEDIA (LCP Poster + Video / Depth-Shader / Ken Burns / Procedural 3D Arm) */}
      <div
        ref={mediaWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Instant LCP Still / Poster Image */}
        <Image
          src={posterSrc}
          alt="Matte-black 6-axis robotic arm assembling a glowing circuit board inside BUILD CLUB"
          fill
          priority
          sizes="100vw"
          className={`object-cover object-[72%_center] sm:object-center ${
            useKenBurns ? "bc-hero-kenburns" : "scale-[1.06]"
          }`}
        />

        {/* 1a. Kling AI Video Loop (when hero-loop.mp4 exists) */}
        {hasVideo && heroAssets.heroLoop && (
          <video
            ref={videoRef}
            muted
            loop
            playsInline
            autoPlay
            preload="metadata"
            poster={heroAssets.heroKeyframe ?? undefined}
            className="absolute inset-0 h-full w-full scale-[1.08] object-cover object-center"
          >
            <source src={heroAssets.heroLoop} type="video/mp4" />
          </video>
        )}

        {/* 1b / 1d. R3F Media Layer: Depth-Parallax Shader OR Procedural 6-Axis Arm Fallback */}
        {(useDepthShader || useProceduralArm) && (
          <div className="absolute inset-0">
            <HeroMediaCanvas
              mode={useDepthShader ? "depth" : "procedural"}
              keyframeSrc={heroAssets.heroKeyframe}
              depthSrc={heroAssets.heroDepth}
              active={inView}
              dprMax={tier.dprMax}
              allowPostprocessing={tier.allowPostprocessing}
              particleScale={tier.particleScale}
              pointerRef={pointerRef}
            />
          </div>
        )}

        {/* Watermark-Masking Vignette & Left Readability Gradient Scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(95deg, rgba(7,9,11,0.97) 0%, rgba(7,9,11,0.88) 38%, rgba(7,9,11,0.42) 68%, rgba(7,9,11,0.72) 100%)",
          }}
        />
        <div
          className="absolute inset-0 sm:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,9,11,0.72) 0%, rgba(7,9,11,0.58) 45%, rgba(7,9,11,0.92) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 68% 48%, transparent 32%, rgba(7,9,11,0.78) 95%)",
          }}
        />
      </div>

      {/* LAYER 2: LIGHT (Volumetric God-Rays, Pulsing Rim Glow, Anamorphic Flare) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <div className="bc-hero-godrays absolute -top-16 -right-12 h-[85%] w-[68%]" />
        <div
          className="bc-hero-flare absolute top-[44%] right-[4%] h-[3px] w-[52%] opacity-60"
        />
        <div
          className="absolute right-[12%] bottom-[16%] h-64 w-64 rounded-full opacity-20 blur-[90px]"
          style={{ background: "radial-gradient(circle, #E8672A, transparent 70%)" }}
        />
      </div>

      {/* LAYER 3: SCOPED R3F OVERLAY (Additive Sparks, Dust Motes, 2deg Mouse Drift, Scoped Postprocessing) */}
      {!reducedMotion && !useProceduralArm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          <HeroOverlayCanvas
            active={inView}
            dprMax={tier.dprMax}
            allowPostprocessing={tier.allowPostprocessing}
            particleScale={tier.particleScale}
            pointerRef={pointerRef}
          />
        </div>
      )}

      {/* LAYER 4: HUD (6% Grid, 2.5vh Letterbox Bars, REC ● Timecode, Telemetry Chips) */}
      <div
        aria-hidden="true"
        className="bc-hero-grid pointer-events-none absolute inset-0 z-[5]"
      />
      <div
        ref={topBarRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 left-0 z-[15] h-[2.5vh] border-b border-[rgba(243,241,234,0.08)] bg-[#07090B]/95"
      />
      <div
        ref={bottomBarRef}
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-[15] h-[2.5vh] border-t border-[rgba(243,241,234,0.08)] bg-[#07090B]/95"
      />

      {/* LAYER 5: CONTENT & LIVE TELEMETRY */}
      <div
        ref={contentWrapRef}
        className="relative z-10 mx-auto w-full max-w-[1360px] px-[clamp(16px,4vw,48px)]"
      >
        <div className="grid grid-cols-1 items-end gap-8 lg:grid-cols-12">
          {/* Left Copy Column */}
          <div className="flex max-w-2xl flex-col items-start lg:col-span-7">
            <div className="flex flex-wrap items-center gap-3">
              <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B6F23A]">
                WORKSHOP {"//"} BUILD CLUB
              </p>
              <span
                aria-hidden="true"
                className="bc-hero-corners inline-flex items-center gap-1.5 border border-[rgba(243,241,234,0.14)] bg-[#07090B]/80 px-2 py-0.5 font-mono text-[10px] tracking-widest text-[#F3F1EA]/85"
              >
                <span className="bc-hero-rec-dot h-1.5 w-1.5 rounded-full bg-[#E8672A]" />
                <span>REC</span>
                <span className="tabular-nums text-[#B6F23A]">
                  {formatTimecode(telemetry.tc)}
                </span>
              </span>
            </div>

            <h1 className="mt-4 font-display text-[clamp(44px,6.8vw,106px)] font-bold leading-[0.94] tracking-[-0.04em] text-[#F3F1EA]">
              <span className="block overflow-hidden">
                <span ref={line1Ref} className="block">
                  BUILD BEYOND
                </span>
              </span>
              <span className="block overflow-hidden">
                <span
                  ref={line2Ref}
                  className="bc-hero-blueprint-text bc-hero-glow-once block"
                >
                  THE BLUEPRINT.
                </span>
              </span>
            </h1>

            <p className="mt-4 font-display text-lg font-semibold tracking-tight text-[#F3F1EA]/90 sm:text-2xl">
              Ideas don&apos;t build themselves. We do.
            </p>

            <p className="mt-3 max-w-xl text-[clamp(15px,1.15vw,18px)] leading-relaxed text-[#B7C0BA] [text-wrap:pretty]">
              A community of curious minds, creative thinkers and ambitious builders turning
              imagination into working hardware, software and experimental technology.
            </p>

            {/* Magnetic CTAs (Full-width on 390px mobile, inline on sm+) */}
            <div className="mt-7 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
              <HeroMagnetic disabled={reducedMotion || tier.isLowEnd} className="w-full sm:w-auto">
                <Link
                  href="/activities"
                  className="bc-hero-cta-primary group inline-flex w-full items-center justify-center gap-2.5 rounded px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.14em] transition-colors sm:w-auto"
                >
                  <Cpu className="h-4 w-4" aria-hidden="true" />
                  <span>ENTER THE WORKSHOP</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </HeroMagnetic>

              <HeroMagnetic disabled={reducedMotion || tier.isLowEnd} className="w-full sm:w-auto">
                <Link
                  href="/join"
                  className="bc-hero-corners group inline-flex w-full items-center justify-center gap-2 rounded border border-[rgba(243,241,234,0.22)] bg-[#12161A]/85 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F3F1EA] backdrop-blur-sm transition-colors hover:border-[#E8672A] hover:text-[#FF8A4C] sm:w-auto"
                >
                  <span>BECOME A MEMBER</span>
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  />
                </Link>
              </HeroMagnetic>
            </div>
          </div>

          {/* Right HUD Telemetry Stack */}
          <div
            aria-label="Live workshop telemetry"
            className="flex flex-wrap gap-2 lg:col-span-5 lg:flex-col lg:items-end"
          >
            {[
              { label: "TEMP", value: `${telemetry.temp}°C`, pulse: true },
              { label: "LATENCY", value: `${telemetry.latency}ms`, pulse: false },
              { label: "RPM", value: telemetry.rpm.toLocaleString("en-US"), pulse: false },
              { label: "BATTERY", value: `${telemetry.battery}%`, pulse: false },
              { label: "DEVICES ONLINE", value: String(telemetry.devices), pulse: true },
            ].map((chip) => (
              <div
                key={chip.label}
                className="bc-hero-corners inline-flex items-center gap-2 border border-[rgba(243,241,234,0.14)] bg-[#07090B]/82 px-3 py-1.5 font-mono text-[11px] tracking-wider backdrop-blur-sm"
              >
                {chip.pulse && (
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#B6F23A] shadow-[0_0_8px_#B6F23A]"
                  />
                )}
                <span className="text-[#8A9199]">{chip.label}</span>
                <span className="tabular-nums font-semibold text-[#B6F23A]">
                  {chip.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
