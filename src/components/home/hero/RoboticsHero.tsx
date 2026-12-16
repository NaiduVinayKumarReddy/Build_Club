"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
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

type QualityTier = "HIGH" | "MEDIUM" | "LOW";

interface TierProfile {
  tier: QualityTier;
  isMobile: boolean;
  allowPostprocessing: boolean;
  allowDepthBlur: boolean;
  allowChromaticAberration: boolean;
  dprMax: number;
  particleScale: number;
}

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
  const ctasRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const pointerRef = useRef<HeroPointerRef>({ x: 0, y: 0 });
  const flashTimerRef = useRef<number | null>(null);

  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [burstSignal, setBurstSignal] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);

  const [tierProfile, setTierProfile] = useState<TierProfile>({
    tier: "MEDIUM",
    isMobile: false,
    allowPostprocessing: true,
    allowDepthBlur: false,
    allowChromaticAberration: false,
    dprMax: 1.5,
    particleScale: 0.65,
  });

  const triggerBurstFlash = useCallback(() => {
    setFlashActive(true);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashActive(false);
    }, 220);
  }, []);

  useEffect(() => {
    return () => {
      if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    };
  }, []);

  // Evaluate HIGH / MEDIUM / LOW degradation tiers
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
      const isLow =
        reducedMotion ||
        cores <= 4 ||
        memory <= 4 ||
        saveData;

      if (isLow) {
        setTierProfile({
          tier: "LOW",
          isMobile,
          allowPostprocessing: false,
          allowDepthBlur: false,
          allowChromaticAberration: false,
          dprMax: isMobile ? 1.35 : 1.25,
          particleScale: 0.4,
        });
      } else if (w >= 1024 && cores >= 6 && memory >= 6 && !isTouch) {
        setTierProfile({
          tier: "HIGH",
          isMobile,
          allowPostprocessing: true,
          allowDepthBlur: true,
          allowChromaticAberration: true,
          dprMax: Math.min(window.devicePixelRatio || 1, 1.75),
          particleScale: 1.0,
        });
      } else {
        setTierProfile({
          tier: "MEDIUM",
          isMobile,
          allowPostprocessing: true,
          allowDepthBlur: false,
          allowChromaticAberration: false,
          dprMax: Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.5),
          particleScale: isMobile ? 0.6 : 0.65,
        });
      }
    };

    evaluate();
    window.addEventListener("resize", evaluate, { passive: true });
    return () => window.removeEventListener("resize", evaluate);
  }, [reducedMotion]);

  // Pause R3F & videos when off-screen or tab hidden
  useEffect(() => {
    const onVis = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVis);

    const el = sectionRef.current;
    if (!el || typeof IntersectionObserver === "undefined") {
      return () => document.removeEventListener("visibilitychange", onVis);
    }

    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { rootMargin: "120px 0px", threshold: 0.01 }
    );
    obs.observe(el);
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      obs.disconnect();
    };
  }, []);

  const desktopVideos = (heroAssets.heroVideos ?? []) as string[];
  const mobileVideo = heroAssets.heroLoopMobile ?? null;
  const hasDesktopVideos = !tierProfile.isMobile && desktopVideos.length > 0 && !reducedMotion;
  const hasMobileVideo = tierProfile.isMobile && Boolean(mobileVideo) && !reducedMotion;

  // Video play/pause control (active clip only)
  useEffect(() => {
    if (hasMobileVideo && mobileVideoRef.current) {
      if (inView && tabVisible && !reducedMotion) {
        mobileVideoRef.current.play().catch(() => {});
      } else {
        mobileVideoRef.current.pause();
      }
    }
    if (hasDesktopVideos) {
      videoRefs.current.forEach((vid, idx) => {
        if (!vid) return;
        if (idx === activeVideoIdx && inView && tabVisible && !reducedMotion) {
          vid.play().catch(() => {});
        } else {
          vid.pause();
        }
      });
    }
  }, [hasMobileVideo, hasDesktopVideos, activeVideoIdx, inView, tabVisible, reducedMotion]);

  useEffect(() => {
    if (!hasDesktopVideos || desktopVideos.length <= 1 || !inView || !tabVisible || reducedMotion) {
      return;
    }
    const id = window.setInterval(() => {
      setActiveVideoIdx((prev) => (prev + 1) % desktopVideos.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [hasDesktopVideos, desktopVideos.length, inView, tabVisible, reducedMotion]);

  // Pointer tracking (desktop) + safe DeviceOrientation fallback (touch)
  useEffect(() => {
    if (reducedMotion || tierProfile.tier === "LOW") return;

    const onPointer = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      pointerRef.current.x = (e.clientX / w) * 2 - 1;
      pointerRef.current.y = -((e.clientY / h) * 2 - 1);
    };

    const onOrient = (e: DeviceOrientationEvent) => {
      if (e.gamma == null || e.beta == null) return;
      pointerRef.current.x = Math.max(-1, Math.min(1, e.gamma / 30));
      pointerRef.current.y = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("deviceorientation", onOrient, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("deviceorientation", onOrient);
    };
  }, [reducedMotion, tierProfile.tier]);

  // Intro choreography & ScrollTrigger exit push
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    let cancelled = false;
    let ctx: { revert: () => void } | null = null;
    let burstTimer = 0;

    Promise.all([import("gsap"), import("gsap/ScrollTrigger")]).then(
      ([{ default: gsap }, { ScrollTrigger }]) => {
        if (cancelled || !sectionRef.current) return;
        gsap.registerPlugin(ScrollTrigger);

        ctx = gsap.context(() => {
          const tl = gsap.timeline();

          if (topBarRef.current && bottomBarRef.current) {
            tl.fromTo(
              topBarRef.current,
              { yPercent: -100, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.75, ease: "expo.out" },
              0
            );
            tl.fromTo(
              bottomBarRef.current,
              { yPercent: 100, opacity: 0 },
              { yPercent: 0, opacity: 1, duration: 0.75, ease: "expo.out" },
              0
            );
          }

          if (mediaWrapRef.current) {
            tl.fromTo(
              mediaWrapRef.current,
              { scale: 1.12, opacity: 0.12 },
              { scale: 1.0, opacity: 1, duration: 1.45, ease: "expo.out" },
              0.04
            );
          }

          const lines = [line1Ref.current, line2Ref.current].filter(Boolean);
          if (lines.length > 0) {
            tl.fromTo(
              lines,
              { yPercent: 110 },
              {
                yPercent: 0,
                duration: 0.95,
                stagger: 0.08,
                ease: "power3.out",
              },
              0.18
            );
          }

          if (ctasRef.current) {
            tl.fromTo(
              ctasRef.current,
              { opacity: 0, y: 12 },
              { opacity: 1, y: 0, duration: 0.6, ease: "power3.out" },
              0.68
            );
          }

          // First spark burst lands right after headline finishes
          burstTimer = window.setTimeout(() => {
            if (!cancelled) {
              setBurstSignal((s) => s + 1);
              triggerBurstFlash();
            }
          }, 1050);

          if (mediaWrapRef.current) {
            gsap.to(mediaWrapRef.current, {
              scale: 1.1,
              opacity: 0.36,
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
              yPercent: -9,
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
      window.clearTimeout(burstTimer);
      ctx?.revert();
    };
  }, [reducedMotion, triggerBurstFlash]);

  const hasDesktopKeyframe = Boolean(heroAssets.heroKeyframe);
  const hasDesktopDepth = Boolean(heroAssets.heroKeyframe && heroAssets.heroDepth);
  const hasMobileKeyframe = Boolean(heroAssets.heroKeyframeMobile);
  const isLow = tierProfile.tier === "LOW";

  const useDesktopDepthShader =
    !tierProfile.isMobile &&
    !hasDesktopVideos &&
    hasDesktopDepth &&
    !isLow &&
    !reducedMotion;
  const useDesktopDolly =
    !tierProfile.isMobile &&
    !hasDesktopVideos &&
    hasDesktopKeyframe &&
    !useDesktopDepthShader &&
    !reducedMotion;
  const useMobileDolly =
    tierProfile.isMobile &&
    !hasMobileVideo &&
    !reducedMotion;
  const useProceduralArm =
    !tierProfile.isMobile &&
    !hasDesktopVideos &&
    !hasDesktopKeyframe &&
    !isLow &&
    !reducedMotion;

  const desktopPoster = heroAssets.heroKeyframe ?? "/images/hero-workshop.webp";
  const mobilePoster = heroAssets.heroKeyframeMobile ?? desktopPoster;
  const activeRun = inView && tabVisible && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      aria-label="BUILD CLUB Workshop Hero"
      className="bc-hero relative -mt-px flex min-h-[calc(100svh-64px)] items-start overflow-hidden border-b border-border bg-[#07090B] pt-[clamp(36px,6vh,72px)] pb-[clamp(48px,8vh,88px)] md:items-center md:py-[clamp(40px,6vh,72px)] lg:min-h-[calc(100svh-72px)]"
    >
      {/* LAYER 1: MEDIA */}
      <div
        ref={mediaWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Desktop LCP Still */}
        <Image
          src={desktopPoster}
          alt="Matte-black 6-axis industrial robotic arm assembling a glowing circuit board inside BUILD CLUB"
          fill
          priority
          sizes="100vw"
          className={`bc-hero-grade hidden object-cover object-[62%_44%] md:block ${
            useDesktopDolly ? "bc-hero-dolly" : "scale-[1.04]"
          }`}
        />

        {/* Mobile 9:16 LCP Still (subject in lower 55%, top 45% dark for copy) */}
        <Image
          src={mobilePoster}
          alt="Matte-black 6-axis industrial robotic arm assembling a glowing circuit board inside BUILD CLUB"
          fill
          priority
          sizes="100vw"
          className={`bc-hero-grade block object-cover object-bottom md:hidden ${
            useMobileDolly ? "bc-hero-dolly" : "scale-[1.04]"
          }`}
        />

        {/* Desktop Video Sequence (Stack A) */}
        {hasDesktopVideos &&
          desktopVideos.map((src, idx) => {
            const isActiveClip = idx === activeVideoIdx;
            return (
              <video
                key={src}
                ref={(el) => {
                  videoRefs.current[idx] = el;
                }}
                muted
                loop
                playsInline
                preload={isActiveClip ? "metadata" : "none"}
                poster={desktopPoster}
                className="bc-hero-grade absolute inset-0 hidden h-full w-full scale-[1.08] object-cover object-[58%_46%] transition-opacity duration-[800ms] md:block"
                style={{ opacity: isActiveClip ? 1 : 0 }}
              >
                <source src={src} type="video/mp4" />
              </video>
            );
          })}

        {/* Mobile 9:16 Video (Stack A) */}
        {hasMobileVideo && mobileVideo && (
          <video
            ref={mobileVideoRef}
            muted
            loop
            playsInline
            preload="metadata"
            poster={hasMobileKeyframe ? mobilePoster : desktopPoster}
            className="bc-hero-grade absolute inset-0 block h-full w-full scale-[1.08] object-cover object-bottom md:hidden"
          >
            <source src={mobileVideo} type="video/mp4" />
          </video>
        )}

        {/* Desktop Depth-Parallax + Rack Focus (Stack B+C) OR Procedural R3F Arm (Stack D) */}
        {(useDesktopDepthShader || useProceduralArm) && (
          <div className="absolute inset-0 hidden md:block">
            <HeroMediaCanvas
              mode={useDesktopDepthShader ? "depth" : "procedural"}
              keyframeSrc={heroAssets.heroKeyframe}
              depthSrc={heroAssets.heroDepth}
              active={activeRun}
              dprMax={tierProfile.dprMax}
              allowPostprocessing={tierProfile.allowPostprocessing}
              allowDepthBlur={tierProfile.allowDepthBlur}
              allowChromaticAberration={tierProfile.allowChromaticAberration}
              particleScale={tierProfile.particleScale}
              pointerRef={pointerRef}
              onPlacementBurst={() => {
                setBurstSignal((s) => s + 1);
                triggerBurstFlash();
              }}
            />
          </div>
        )}

        {/* Desktop Left-to-Right Readability Scrim */}
        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(95deg, rgba(7,9,11,0.96) 0%, rgba(7,9,11,0.86) 34%, rgba(7,9,11,0.28) 62%, rgba(7,9,11,0.56) 100%)",
          }}
        />
        {/* Mobile Top-to-Bottom Readability Scrim (Top 45% text, lower 55% subject) */}
        <div
          className="absolute inset-0 md:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,9,11,0.95) 0%, rgba(7,9,11,0.84) 38%, rgba(7,9,11,0.24) 68%, rgba(7,9,11,0.52) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 64% 48%, transparent 38%, rgba(7,9,11,0.68) 98%)",
          }}
        />
      </div>

      {/* LAYER 2: LIGHT (2 God-Ray Shafts, Pulsing Orange Rim, Flickering Teal Fill, Reactive Burst Flare) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <div className="bc-hero-godrays absolute -top-16 -right-12 h-[85%] w-[68%]" />
        <div className="bc-hero-teal-fill absolute inset-0" />
        <div
          className="bc-hero-burst-flash absolute inset-0"
          style={{ opacity: flashActive && !reducedMotion ? 1 : 0 }}
        />
        <div
          className="bc-hero-flare absolute top-[68%] right-[12%] h-[3px] w-[58%] transition-all duration-300 md:top-[55%] md:right-[6%] md:w-[46%]"
          style={{
            opacity: flashActive && !reducedMotion ? 0.96 : 0.44,
            transform: flashActive && !reducedMotion ? "scaleX(1.12)" : "scaleX(0.94)",
          }}
        />
      </div>

      {/* LAYER 3: SCOPED R3F OVERLAY (Soft Additive Sparks, DoF Dust Motes, FBM Haze; <=60 particles on mobile) */}
      {!reducedMotion && !isLow && !useProceduralArm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          <HeroOverlayCanvas
            active={activeRun}
            isMobile={tierProfile.isMobile}
            dprMax={tierProfile.dprMax}
            allowPostprocessing={tierProfile.allowPostprocessing}
            allowChromaticAberration={tierProfile.allowChromaticAberration}
            particleScale={tierProfile.particleScale}
            pointerRef={pointerRef}
            burstSignal={burstSignal}
            onSparkBurst={triggerBurstFlash}
          />
        </div>
      )}

      {/* LOW-TIER CSS SPARK FALLBACK (few soft embers, zero WebGL) */}
      {!reducedMotion && isLow && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="bc-hero-css-spark absolute h-1.5 w-1.5 rounded-full bg-[#FF8A4C] shadow-[0_0_8px_#FF8A4C]"
              style={{
                right: `${30 + i * 3}%`,
                bottom: `${22 + (i % 3) * 4}%`,
                animationDelay: `${i * 0.35}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* LAYER 4: PURE IoT AMBIENCE (NO TEXT, NO NUMBERS — Desktop/Tablet PCB Pulses, LEDs, Signal Ring) */}
      {!reducedMotion && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[5] hidden md:block">
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            <path
              d="M 520 438 L 575 438 L 605 462 L 665 462"
              fill="none"
              stroke="#B6F23A"
              strokeWidth="1.8"
              strokeLinecap="round"
              className="bc-hero-trace-pulse"
              style={{ filter: "drop-shadow(0 0 6px #B6F23A)" }}
            />
            <path
              d="M 548 478 L 612 478 L 642 454 L 705 454"
              fill="none"
              stroke="#B6F23A"
              strokeWidth="1.6"
              strokeLinecap="round"
              className="bc-hero-trace-pulse bc-hero-trace-pulse-delay-1"
              style={{ filter: "drop-shadow(0 0 6px #B6F23A)" }}
            />
            <path
              d="M 605 426 L 645 445 L 690 445 L 725 468"
              fill="none"
              stroke="#FF8A4C"
              strokeWidth="1.5"
              strokeLinecap="round"
              className="bc-hero-trace-pulse bc-hero-trace-pulse-delay-2"
              style={{ filter: "drop-shadow(0 0 6px #FF8A4C)" }}
            />
            <circle cx="655" cy="468" r="2.5" fill="#B6F23A" className="bc-hero-led-a" />
            <circle cx="672" cy="472" r="2.2" fill="#B6F23A" className="bc-hero-led-b" />
            <circle cx="628" cy="458" r="2.3" fill="#FF8A4C" className="bc-hero-led-c" />
            <circle cx="694" cy="456" r="2.2" fill="#B6F23A" className="bc-hero-led-d" />
          </svg>

          <div className="absolute right-[33%] bottom-[21%] h-14 w-14">
            <span className="bc-hero-signal-ring absolute inset-0 rounded-full border border-[#B6F23A]/50" />
          </div>
        </div>
      )}

      {/* 2.5vh Letterbox Bars */}
      <div
        ref={topBarRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 right-0 left-0 z-[15] h-[2.5vh] bg-[#07090B]"
      />
      <div
        ref={bottomBarRef}
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-0 left-0 z-[15] h-[2.5vh] bg-[#07090B]"
      />

      {/* LAYER 5: CLEAN CONTENT (No chips, no REC, no mqtt, no grid, no brackets) */}
      <div
        ref={contentWrapRef}
        className="relative z-10 mx-auto w-full max-w-[1360px] px-[clamp(16px,4vw,48px)]"
      >
        <div className="flex max-w-xl flex-col items-start">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B6F23A]">
            WORKSHOP {"//"} BUILD CLUB
          </p>

          <h1 className="mt-3 font-display text-[clamp(38px,7vw,98px)] font-bold leading-[0.94] tracking-[-0.04em] text-[#F3F1EA]">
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

          <p className="mt-3.5 font-display text-lg font-semibold tracking-tight text-[#F3F1EA]/90 sm:text-2xl">
            Ideas don&apos;t build themselves. We do.
          </p>

          <p className="mt-2.5 max-w-lg text-[clamp(14px,1.1vw,17px)] leading-relaxed text-[#B7C0BA] [text-wrap:pretty]">
            A community of curious minds, creative thinkers and ambitious builders turning
            imagination into working hardware, software and experimental technology.
          </p>

          <div
            ref={ctasRef}
            className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center"
          >
            <HeroMagnetic disabled={reducedMotion || isLow} className="w-full sm:w-auto">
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

            <HeroMagnetic disabled={reducedMotion || isLow} className="w-full sm:w-auto">
              <Link
                href="/join"
                className="group inline-flex w-full items-center justify-center gap-2 rounded border border-[rgba(243,241,234,0.26)] bg-[#12161A]/80 px-6 py-3.5 font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#F3F1EA] backdrop-blur-sm transition-colors hover:border-[#E8672A] hover:text-[#FF8A4C] sm:w-auto"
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
      </div>
    </section>
  );
}
