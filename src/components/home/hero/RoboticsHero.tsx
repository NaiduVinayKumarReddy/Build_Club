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

const SCENE_CHAPTERS = [
  "SCENE 01 // ASSEMBLY",
  "SCENE 02 // SENSING",
  "SCENE 03 // DEXTERITY",
] as const;

const HUD_CALLOUTS = [
  {
    id: "j3",
    text: "J3 TORQUE 4.2 Nm",
    boxClass: "right-[20%] top-[24%]",
    line: "M 390 120 L 348 120 L 318 148",
    dot: { cx: 318, cy: 148 },
  },
  {
    id: "gripper",
    text: "GRIPPER 0.02 mm",
    boxClass: "right-[14%] top-[53%]",
    line: "M 398 250 L 352 250 L 320 236",
    dot: { cx: 320, cy: 236 },
  },
  {
    id: "sensor",
    text: "SENSOR ARRAY ONLINE",
    boxClass: "right-[16%] bottom-[22%]",
    line: "M 392 342 L 345 342 L 315 305",
    dot: { cx: 315, cy: 305 },
  },
] as const;

const MQTT_SAMPLES = [
  "[mqtt] robot/arm/j3 → 4.2Nm",
  "[mqtt] gripper/gap → 0.02mm LOCKED",
  "[mqtt] esp32/node-07 → RSSI -68dBm",
  "[mqtt] pcb/rail_3v3 → 3.304V OK",
  "[mqtt] sensor/thermal → 42.7°C",
  "[mqtt] imu/pitch → +0.18 deg",
] as const;

const BG_NODES = [
  { id: 0, x: 54, y: 14 },
  { id: 1, x: 64, y: 22 },
  { id: 2, x: 74, y: 12 },
  { id: 3, x: 86, y: 20 },
  { id: 4, x: 60, y: 36 },
  { id: 5, x: 78, y: 32 },
  { id: 6, x: 90, y: 38 },
  { id: 7, x: 68, y: 46 },
] as const;

const BG_EDGES: Array<[number, number]> = [
  [0, 1],
  [1, 2],
  [2, 3],
  [1, 4],
  [2, 5],
  [3, 6],
  [4, 5],
  [5, 6],
  [4, 7],
  [5, 7],
];

function formatTimecode(seconds: number): string {
  const hrs = String(Math.floor(seconds / 3600)).padStart(2, "0");
  const mins = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
  const secs = String(seconds % 60).padStart(2, "0");
  const frames = String((seconds * 7) % 24).padStart(2, "0");
  return `${hrs}:${mins}:${secs}:${frames}`;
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
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const topBarRef = useRef<HTMLDivElement>(null);
  const bottomBarRef = useRef<HTMLDivElement>(null);
  const hudWrapRef = useRef<HTMLDivElement>(null);
  const telemetryStripRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const pointerRef = useRef<HeroPointerRef>({ x: 0, y: 0 });
  const flashTimerRef = useRef<number | null>(null);

  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [burstSignal, setBurstSignal] = useState(0);
  const [flashActive, setFlashActive] = useState(false);
  const [activeVideoIdx, setActiveVideoIdx] = useState(0);
  const [activeCalloutIdx, setActiveCalloutIdx] = useState(0);
  const [activeNodeId, setActiveNodeId] = useState(1);

  const [tierProfile, setTierProfile] = useState<TierProfile>({
    tier: "MEDIUM",
    isMobile: false,
    allowPostprocessing: true,
    allowDepthBlur: false,
    allowChromaticAberration: false,
    dprMax: 1.5,
    particleScale: 0.65,
  });

  const [telemetry, setTelemetry] = useState({
    temp: 42.7,
    latency: 12,
    rpm: 3480,
    battery: 87,
    devices: 128,
    tc: 412,
    flipKey: 0,
  });

  const [mqttLines, setMqttLines] = useState<string[]>([
    MQTT_SAMPLES[0],
    MQTT_SAMPLES[1],
    MQTT_SAMPLES[2],
  ]);

  const triggerBurstFlash = useCallback(() => {
    setFlashActive(true);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashActive(false);
    }, 230);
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
        saveData ||
        (isTouch && isMobile);

      if (isLow) {
        setTierProfile({
          tier: "LOW",
          isMobile,
          allowPostprocessing: false,
          allowDepthBlur: false,
          allowChromaticAberration: false,
          dprMax: 1.25,
          particleScale: 0.3,
        });
      } else if (w >= 1100 && cores >= 6 && memory >= 6 && !isTouch) {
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
          dprMax: Math.min(window.devicePixelRatio || 1, 1.5),
          particleScale: 0.58,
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

  // Motion Stack A: multi-video sequence playback (active clip only decoding)
  const videos = (heroAssets.heroVideos ?? []) as string[];
  const hasVideos = videos.length > 0 && !reducedMotion;

  useEffect(() => {
    if (!hasVideos) return;
    videoRefs.current.forEach((vid, idx) => {
      if (!vid) return;
      if (idx === activeVideoIdx && inView && tabVisible && !reducedMotion) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }, [hasVideos, activeVideoIdx, inView, tabVisible, reducedMotion]);

  useEffect(() => {
    if (!hasVideos || videos.length <= 1 || !inView || !tabVisible || reducedMotion) return;
    const id = window.setInterval(() => {
      setActiveVideoIdx((prev) => (prev + 1) % videos.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [hasVideos, videos.length, inView, tabVisible, reducedMotion]);

  // Pointer tracking for 2-deg R3F drift, depth-parallax & subtle reticle tracking
  useEffect(() => {
    if (reducedMotion || tierProfile.tier === "LOW") return;
    if (!window.matchMedia("(pointer: fine)").matches) return;

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const w = Math.max(1, window.innerWidth);
      const h = Math.max(1, window.innerHeight);
      const nx = (e.clientX / w) * 2 - 1;
      const ny = -((e.clientY / h) * 2 - 1);
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;

      if (reticleRef.current) {
        reticleRef.current.style.transform = `translate3d(${(nx * 6).toFixed(1)}px, ${(-ny * 5).toFixed(1)}px, 0)`;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, [reducedMotion, tierProfile.tier]);

  // Live telemetry + MQTT mini terminal + HUD callouts + background node flash
  useEffect(() => {
    if (reducedMotion || !inView || !tabVisible) return;
    let step = 2;

    const telId = window.setInterval(() => {
      step += 1;
      setTelemetry((prev) => ({
        temp: Number((42.4 + ((prev.temp * 7 + 0.3) % 0.8)).toFixed(1)),
        latency: 11 + ((prev.latency + 1) % 4),
        rpm: 3450 + ((prev.rpm - 3450 + 25) % 90),
        battery: prev.battery > 85 ? prev.battery - 1 : 88,
        devices: 127 + ((prev.devices - 127 + 1) % 4),
        tc: prev.tc + 1,
        flipKey: step,
      }));
      setMqttLines((prev) => [
        ...prev.slice(-2),
        MQTT_SAMPLES[step % MQTT_SAMPLES.length],
      ]);
      setActiveNodeId((step * 3) % BG_NODES.length);
    }, 1700);

    const calloutId = window.setInterval(() => {
      setActiveCalloutIdx((prev) => (prev + 1) % HUD_CALLOUTS.length);
    }, 3200);

    return () => {
      window.clearInterval(telId);
      window.clearInterval(calloutId);
    };
  }, [reducedMotion, inView, tabVisible]);

  // Intro Sequence & ScrollTrigger Exit Scrub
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
              { scale: 1.13, opacity: 0.18 },
              { scale: 1.0, opacity: 1, duration: 1.45, ease: "expo.out" },
              0.05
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
              0.15
            );
          }

          if (hudWrapRef.current) {
            tl.fromTo(
              hudWrapRef.current,
              { opacity: 0 },
              { opacity: 1, duration: 0.65, ease: "power3.out" },
              0.55
            );
          }

          if (telemetryStripRef.current) {
            tl.fromTo(
              telemetryStripRef.current.children,
              { opacity: 0, y: 8 },
              { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, ease: "power3.out" },
              0.68
            );
          }

          // First spark burst lands right after the headline finishes (~1.05s)
          burstTimer = window.setTimeout(() => {
            if (!cancelled) {
              setBurstSignal((s) => s + 1);
              triggerBurstFlash();
            }
          }, 1050);

          // Scroll exit push: media scales up & fades while content drifts up slower
          if (mediaWrapRef.current) {
            gsap.to(mediaWrapRef.current, {
              scale: 1.1,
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

  const hasKeyframe = Boolean(heroAssets.heroKeyframe);
  const hasDepth = Boolean(heroAssets.heroKeyframe && heroAssets.heroDepth);
  const isLow = tierProfile.tier === "LOW";

  // Motion stack selection
  const useDepthShader =
    !hasVideos && hasDepth && !isLow && !reducedMotion;
  const useKenBurns =
    !hasVideos && hasKeyframe && !useDepthShader && !reducedMotion;
  const useProceduralArm =
    !hasVideos && !hasKeyframe && !isLow && !reducedMotion;

  const posterSrc = heroAssets.heroKeyframe ?? "/images/hero-workshop.webp";
  const activeRun = inView && tabVisible && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      aria-label="BUILD CLUB Workshop Hero"
      className="bc-hero relative -mt-px flex min-h-[calc(100svh-64px)] items-center overflow-hidden border-b border-border bg-[#07090B] pt-[clamp(32px,4.5vh,56px)] pb-[clamp(86px,11vh,120px)] lg:min-h-[calc(100svh-72px)]"
    >
      {/* LAYER 1: MEDIA (LCP Poster + A: Video Sequence / B+C: Depth-Parallax & Arm Sway / D: Procedural 3D Arm) */}
      <div
        ref={mediaWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Instant LCP Still / Poster Image (reframed right-center third) */}
        <Image
          src={posterSrc}
          alt="Matte-black 6-axis industrial robotic arm assembling a glowing circuit board inside BUILD CLUB"
          fill
          priority
          sizes="100vw"
          className={`bc-hero-grade object-cover object-[64%_42%] sm:object-[58%_46%] ${
            useKenBurns ? "bc-hero-kenburns" : "scale-[1.04]"
          }`}
        />

        {/* Stack A: Multi-Clip Video Sequence with 0.8s Crossfade */}
        {hasVideos &&
          videos.map((src, idx) => {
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
                poster={heroAssets.heroKeyframe ?? undefined}
                className="bc-hero-grade absolute inset-0 h-full w-full scale-[1.08] object-cover object-[58%_46%] transition-opacity duration-[800ms]"
                style={{ opacity: isActiveClip ? 1 : 0 }}
              >
                <source src={src} type="video/mp4" />
              </video>
            );
          })}

        {/* Stack B+C / D: Scoped R3F Media Canvas */}
        {(useDepthShader || useProceduralArm) && (
          <div className="absolute inset-0">
            <HeroMediaCanvas
              mode={useDepthShader ? "depth" : "procedural"}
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

        {/* Watermark-Masking Vignette & Left Readability Gradient Scrim */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(96deg, rgba(7,9,11,0.97) 0%, rgba(7,9,11,0.88) 34%, rgba(7,9,11,0.34) 62%, rgba(7,9,11,0.62) 100%)",
          }}
        />
        {/* Stronger Vertical Contrast Scrim on 390px Mobile */}
        <div
          className="absolute inset-0 sm:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,9,11,0.72) 0%, rgba(7,9,11,0.62) 48%, rgba(7,9,11,0.94) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 64% 48%, transparent 36%, rgba(7,9,11,0.72) 96%)",
          }}
        />
      </div>

      {/* LAYER 2: LIGHT (God-Rays, Pulsing Rim, Flickering Teal Fill, Reactive Burst Flash, Anamorphic Flare) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <div className="bc-hero-godrays absolute -top-16 -right-12 h-[85%] w-[68%]" />
        <div className="bc-hero-teal-fill absolute inset-0" />
        <div
          className="bc-hero-burst-flash absolute inset-0"
          style={{ opacity: flashActive && !reducedMotion ? 1 : 0 }}
        />
        <div
          className="bc-hero-flare absolute top-[54%] right-[6%] h-[3px] w-[48%] transition-all duration-300"
          style={{
            opacity: flashActive && !reducedMotion ? 0.95 : 0.48,
            transform: flashActive && !reducedMotion ? "scaleX(1.12)" : "scaleX(0.95)",
          }}
        />
      </div>

      {/* LAYER 3: SCOPED R3F OVERLAY (Soft Radial Spark Bursts, DoF Dust Motes, FBM Haze, 2deg Mouse Drift) */}
      {!reducedMotion && !isLow && !useProceduralArm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          <HeroOverlayCanvas
            active={activeRun}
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

      {/* LOW-TIER CSS SPARK FALLBACK (few additive round embers, zero WebGL overhead) */}
      {!reducedMotion && isLow && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4] hidden sm:block">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="bc-hero-css-spark absolute h-1.5 w-1.5 rounded-full bg-[#FF8A4C] shadow-[0_0_8px_#FF8A4C]"
              style={{
                right: `${31 + i * 2}%`,
                bottom: `${30 + (i % 2) * 5}%`,
                animationDelay: `${i * 0.38}s`,
              }}
            />
          ))}
        </div>
      )}

      {/* LAYER 4: IoT LIFE OVERLAY + HUD RETICLE & CALLOUTS (Desktop/Tablet only, hidden on 390px mobile) */}
      <div
        ref={hudWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[6] hidden md:block"
      >
        {/* Faint Background Network Graph (8 nodes, hairline edges, node flash) */}
        <svg
          viewBox="0 0 100 60"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full opacity-35"
        >
          {BG_EDGES.map(([a, b], i) => (
            <line
              key={i}
              x1={BG_NODES[a].x}
              y1={BG_NODES[a].y}
              x2={BG_NODES[b].x}
              y2={BG_NODES[b].y}
              stroke="rgba(182, 242, 58, 0.14)"
              strokeWidth="0.14"
            />
          ))}
          {BG_NODES.map((n) => {
            const lit = n.id === activeNodeId;
            return (
              <circle
                key={n.id}
                cx={n.x}
                cy={n.y}
                r={lit ? 0.55 : 0.32}
                fill={lit ? "#B6F23A" : "rgba(243,241,234,0.3)"}
              />
            );
          })}
        </svg>

        {/* PCB Data Pulses + Irregular LEDs + Expanding Signal Rings (aligned to PCB zone) */}
        {!reducedMotion && (
          <svg
            viewBox="0 0 1000 600"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 h-full w-full"
          >
            {/* Staggered PCB Data Trace Pulses */}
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

            {/* Irregular Believable Board LEDs */}
            <circle cx="655" cy="468" r="2.6" fill="#B6F23A" className="bc-hero-led-a" />
            <circle cx="672" cy="472" r="2.2" fill="#B6F23A" className="bc-hero-led-b" />
            <circle cx="628" cy="458" r="2.4" fill="#FF8A4C" className="bc-hero-led-c" />
            <circle cx="694" cy="456" r="2.2" fill="#B6F23A" className="bc-hero-led-d" />
          </svg>
        )}

        {/* Expanding Lime Radio Signal Rings Emitting From ESP32/PCB Zone */}
        {!reducedMotion && (
          <div className="absolute right-[33%] bottom-[21%] h-14 w-14">
            <span className="bc-hero-signal-ring absolute inset-0 rounded-full border border-[#B6F23A]/55" />
            <span className="bc-hero-signal-ring bc-hero-signal-ring-2 absolute inset-0 rounded-full border border-[#B6F23A]/40" />
          </div>
        )}

        {/* Targeting Reticle Tracking Gripper Tip */}
        <div
          ref={reticleRef}
          className="absolute top-[52%] right-[36.5%] h-14 w-14 -translate-y-1/2 transition-transform duration-150"
        >
          <div className="bc-hero-corners h-full w-full border border-[#E8672A]/45 bg-[#E8672A]/[0.03]">
            <span className="absolute top-1/2 left-1/2 h-1.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#B6F23A]" />
          </div>
        </div>

        {/* Cycling HUD Leader Callouts */}
        <svg viewBox="0 0 500 420" className="absolute inset-0 h-full w-full" preserveAspectRatio="none">
          {HUD_CALLOUTS.map((c, idx) => {
            const show = idx === activeCalloutIdx;
            return (
              <g
                key={c.id}
                style={{
                  opacity: show ? 0.9 : 0.14,
                  transition: "opacity 600ms cubic-bezier(0.16, 1, 0.3, 1)",
                }}
              >
                <path d={c.line} fill="none" stroke="#E8672A" strokeWidth="1.15" />
                <circle cx={c.dot.cx} cy={c.dot.cy} r="2.6" fill="#B6F23A" />
              </g>
            );
          })}
        </svg>

        {HUD_CALLOUTS.map((c, idx) => {
          const show = idx === activeCalloutIdx;
          return (
            <div
              key={c.id}
              className={`bc-hero-corners absolute border border-[rgba(243,241,234,0.18)] bg-[#07090B]/82 px-2.5 py-1 font-mono text-[10px] tracking-wider text-[#B6F23A] backdrop-blur-sm transition-opacity duration-500 ${c.boxClass}`}
              style={{ opacity: show ? 0.95 : 0.2 }}
            >
              {c.text}
            </div>
          );
        })}
      </div>

      {/* 6% Blueprint Grid & 2.5vh Letterbox Bars */}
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

      {/* LAYER 5: CONTENT (Left 40% Clean Typography, CTAs, MQTT Mini Terminal) */}
      <div
        ref={contentWrapRef}
        className="relative z-10 mx-auto w-full max-w-[1360px] px-[clamp(16px,4vw,48px)]"
      >
        <div className="flex max-w-xl flex-col items-start">
          {/* Eyebrow + REC Timecode + Chapter Tag */}
          <div className="flex flex-wrap items-center gap-3">
            <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.22em] text-[#B6F23A]">
              WORKSHOP {"//"} BUILD CLUB
            </p>
            <span
              aria-hidden="true"
              className="bc-hero-corners inline-flex items-center gap-1.5 border border-[rgba(243,241,234,0.14)] bg-[#07090B]/85 px-2 py-0.5 font-mono text-[10px] tracking-widest text-[#F3F1EA]/85"
            >
              <span className="bc-hero-rec-dot h-1.5 w-1.5 rounded-full bg-[#E8672A]" />
              <span>REC</span>
              <span className="tabular-nums text-[#B6F23A]">
                {formatTimecode(telemetry.tc)}
              </span>
            </span>
            {hasVideos && (
              <span
                aria-hidden="true"
                className="font-mono text-[10px] tracking-widest text-[#8A9199]"
              >
                {SCENE_CHAPTERS[activeVideoIdx % SCENE_CHAPTERS.length]}
              </span>
            )}
          </div>

          {/* Masked Line-by-Line Headline */}
          <h1 className="mt-3.5 font-display text-[clamp(44px,6.4vw,98px)] font-bold leading-[0.94] tracking-[-0.04em] text-[#F3F1EA]">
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

          <p className="mt-2.5 max-w-lg text-[clamp(15px,1.1vw,17px)] leading-relaxed text-[#B7C0BA] [text-wrap:pretty]">
            A community of curious minds, creative thinkers and ambitious builders turning
            imagination into working hardware, software and experimental technology.
          </p>

          {/* Magnetic CTAs */}
          <div className="mt-6 flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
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

          {/* MQTT Mini Terminal (Bottom-Left under CTAs, 3 lines max, 55% opacity) */}
          <div
            aria-hidden="true"
            className="mt-5 hidden max-w-md flex-col gap-1 font-mono text-[10px] leading-snug text-[#B6F23A] opacity-55 sm:flex"
          >
            {mqttLines.map((line, i) => (
              <div key={`${telemetry.flipKey}-${i}`} className="truncate">
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* BOTTOM HORIZONTAL TELEMETRY BAR (Relocated away from robotic arm & gripper) */}
      <div
        aria-label="Live workshop telemetry"
        className="pointer-events-none absolute inset-x-0 bottom-[2.6vh] z-20 border-t border-[rgba(243,241,234,0.08)] bg-[#07090B]/78 backdrop-blur-sm"
      >
        <div
          ref={telemetryStripRef}
          className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-[clamp(16px,4vw,48px)] py-2"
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
              className="bc-hero-corners inline-flex items-center gap-2 border border-[rgba(243,241,234,0.12)] bg-[#12161A]/80 px-2.5 py-1 font-mono text-[10px] tracking-wider sm:text-[11px]"
            >
              {chip.pulse && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#B6F23A] shadow-[0_0_8px_#B6F23A]"
                />
              )}
              <span className="text-[#8A9199]">{chip.label}</span>
              <span
                key={`${chip.label}-${telemetry.flipKey}`}
                className="bc-hero-digit-flip tabular-nums font-semibold text-[#B6F23A]"
              >
                {chip.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
