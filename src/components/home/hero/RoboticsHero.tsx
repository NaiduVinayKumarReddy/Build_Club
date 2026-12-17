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

const WorkshopAtmosphereCanvas = dynamic(
  () =>
    import("./WorkshopAtmosphereCanvas").then(
      (m) => m.WorkshopAtmosphereCanvas
    ),
  { ssr: false }
);

const HERO_INTRO_KEY = "buildclub-hero-intro-v2";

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
  const line1MaskRef = useRef<HTMLSpanElement>(null);
  const line2MaskRef = useRef<HTMLSpanElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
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
          dprMax: Math.min(window.devicePixelRatio || 1, 1.5),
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

  // Intro choreography (first visit per session) + RAF scroll-exit push (immune to StrictMode ScrollTrigger kill)
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    let cancelled = false;
    let introTl: { kill: () => void } | null = null;
    let burstTimer = 0;
    let scrollRaf = 0;

    let firstVisit = true;
    try {
      firstVisit = window.sessionStorage.getItem(HERO_INTRO_KEY) !== "1";
      window.sessionStorage.setItem(HERO_INTRO_KEY, "1");
    } catch {
      firstVisit = true;
    }

    import("gsap").then(({ default: gsap }) => {
      if (cancelled || !sectionRef.current) return;

      if (firstVisit) {
        const tl = gsap.timeline();
        introTl = tl;

        if (mediaWrapRef.current) {
          tl.fromTo(
            mediaWrapRef.current,
            { scale: 1.06 },
            { scale: 1.0, duration: 1.2, ease: "expo.out" },
            0
          );
        }

        const masks = [line1MaskRef.current, line2MaskRef.current].filter(
          (m): m is HTMLSpanElement => Boolean(m)
        );
        masks.forEach((m) => {
          m.style.overflow = "hidden";
        });

        const lines = [line1Ref.current, line2Ref.current].filter(Boolean);
        if (lines.length > 0) {
          tl.fromTo(
            lines,
            { yPercent: 110 },
            {
              yPercent: 0,
              duration: 0.9,
              stagger: 0.08,
              ease: "power3.out",
              onComplete: () => {
                masks.forEach((m) => {
                  m.style.overflow = "visible";
                });
              },
            },
            0.15
          );
        }

        if (ctasRef.current) {
          tl.fromTo(
            ctasRef.current,
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 0.55, ease: "power3.out" },
            0.62
          );
        }

        burstTimer = window.setTimeout(() => {
          if (!cancelled) {
            setBurstSignal((s) => s + 1);
            triggerBurstFlash();
          }
        }, 980);
      } else {
        if (line1MaskRef.current) line1MaskRef.current.style.overflow = "visible";
        if (line2MaskRef.current) line2MaskRef.current.style.overflow = "visible";
        setBurstSignal((s) => s + 1);
      }
    });

    const applyExitScroll = () => {
      scrollRaf = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const total = Math.max(1, rect.height);
      const exitP = Math.min(1, Math.max(0, (72 - rect.top) / total));

      if (mediaWrapRef.current && exitP > 0) {
        const s = 1 + exitP * 0.09;
        const op = Math.max(0.24, 1 - exitP * 0.76);
        mediaWrapRef.current.style.transform = `scale(${s.toFixed(4)})`;
        mediaWrapRef.current.style.opacity = op.toFixed(3);
      } else if (mediaWrapRef.current && exitP === 0) {
        mediaWrapRef.current.style.transform = "";
        mediaWrapRef.current.style.opacity = "";
      }

      if (contentWrapRef.current) {
        const ty = -exitP * 42;
        const op = Math.max(0.28, 1 - exitP * 0.72);
        contentWrapRef.current.style.transform =
          exitP > 0 ? `translate3d(0, ${ty.toFixed(1)}px, 0)` : "";
        contentWrapRef.current.style.opacity = exitP > 0 ? op.toFixed(3) : "";
      }
    };

    const onScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(applyExitScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelled = true;
      window.clearTimeout(burstTimer);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      introTl?.kill();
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

  const desktopPoster = heroAssets.heroKeyframe ?? "/images/workshop/hero-workshop-16x9.webp";
  const mobilePoster = heroAssets.heroKeyframeMobile ?? "/images/workshop/hero-workshop-9x16.webp";
  const activeRun = inView && tabVisible && !reducedMotion;

  return (
    <section
      ref={sectionRef}
      aria-label="BUILD CLUB Workshop Hero"
      className="bc-hero relative flex h-[calc(100svh-64px)] min-h-[540px] items-stretch overflow-hidden bg-[#07090B] pt-4 pb-[max(16px,env(safe-area-inset-bottom,16px))] md:h-auto md:min-h-[calc(100svh-72px)] md:items-center md:py-[clamp(36px,5vh,64px)]"
    >
      {/* LAYER 1: MEDIA */}
      <div
        ref={mediaWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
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

        <Image
          src={mobilePoster}
          alt="Matte-black 6-axis industrial robotic arm assembling a glowing circuit board inside BUILD CLUB"
          fill
          priority
          sizes="100vw"
          className={`bc-hero-grade block object-cover object-[52%_100%] md:hidden ${
            useMobileDolly ? "bc-hero-dolly" : "scale-[1.04]"
          }`}
        />

        {/* Foreground Blurred PCB Depth Layer for Ken Burns Parallax */}
        {!reducedMotion && (
          <Image
            src="/images/workshop/pcb-foreground-blur.webp"
            alt=""
            fill
            sizes="100vw"
            className="bc-hero-fg-pcb pointer-events-none object-cover object-bottom opacity-45 mix-blend-screen"
          />
        )}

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

        <div
          className="absolute inset-0 hidden md:block"
          style={{
            background:
              "linear-gradient(95deg, rgba(7,9,11,0.96) 0%, rgba(7,9,11,0.86) 34%, rgba(7,9,11,0.22) 62%, rgba(7,9,11,0.52) 100%)",
          }}
        />
        <div
          className="absolute inset-0 md:hidden"
          style={{
            background:
              "linear-gradient(180deg, rgba(7,9,11,0.94) 0%, rgba(7,9,11,0.72) 28%, rgba(7,9,11,0.08) 54%, rgba(7,9,11,0.26) 78%, rgba(7,9,11,0.9) 100%)",
          }}
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse at 64% 48%, transparent 38%, rgba(7,9,11,0.62) 98%)",
          }}
        />
      </div>

      {/* LAYER 2: LIGHT (God-Rays, Pulsing Rim, Flickering Teal Fill, Reactive Burst Flare) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <div className="bc-hero-godrays absolute -top-16 -right-12 h-[85%] w-[68%]" />
        <div className="bc-hero-teal-fill absolute inset-0" />
        <div
          className="bc-hero-burst-flash absolute inset-0"
          style={{ opacity: flashActive && !reducedMotion ? 1 : 0 }}
        />
        <div
          className="bc-hero-flare absolute top-[66%] right-[12%] h-[3px] w-[58%] transition-all duration-300 md:top-[55%] md:right-[6%] md:w-[46%]"
          style={{
            opacity: flashActive && !reducedMotion ? 0.96 : 0.44,
            transform: flashActive && !reducedMotion ? "scaleX(1.12)" : "scaleX(0.94)",
          }}
        />
      </div>

      {/* LAYER 3: LIGHTWEIGHT WORKSHOP ATMOSPHERE CANVAS (Volumetric Haze, Dust Bokeh, Solder Sparks & Smoke, Warm SMD Glows) */}
      {!reducedMotion && !useProceduralArm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          <WorkshopAtmosphereCanvas
            active={activeRun}
            isMobile={tierProfile.isMobile}
            reducedMotion={reducedMotion}
            burstSignal={burstSignal}
            pointerRef={pointerRef}
            onSparkBurst={triggerBurstFlash}
          />
        </div>
      )}

      {/* Soft Gradient Dissolve at Bottom Edge for Seamless Section Handoff */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-[14] h-16 md:h-20"
        style={{
          background:
            "linear-gradient(180deg, transparent 0%, rgba(7,9,11,0.72) 60%, #07090B 100%)",
        }}
      />

      {/* LAYER 5: CONTENT */}
      <div
        ref={contentWrapRef}
        className="relative z-20 mx-auto flex w-full max-w-[1360px] flex-col justify-between px-[clamp(16px,4vw,48px)] md:block"
      >
        <div className="flex max-w-xl flex-col items-start md:contents">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-[#B6F23A] sm:text-[13px]">
              BUILD CLUB WORKSHOP
            </p>

            <h1 className="mt-1.5 font-display text-[clamp(2.6rem,11vw,3.6rem)] font-bold leading-[0.94] tracking-[-0.04em] text-[#F3F1EA] md:mt-3 md:text-[clamp(54px,6.4vw,96px)] md:leading-[0.96]">
              <span ref={line1MaskRef} className="block overflow-visible">
                <span ref={line1Ref} className="block">
                  BUILD BEYOND
                </span>
              </span>
              <span ref={line2MaskRef} className="block overflow-visible">
                <span
                  ref={line2Ref}
                  className="bc-hero-blueprint-text bc-hero-glow-once block"
                >
                  THE BLUEPRINT.
                </span>
              </span>
            </h1>

            <p className="mt-2 font-display text-[1.28rem] leading-[1.2] font-semibold tracking-tight text-[#F3F1EA]/95 sm:text-2xl md:mt-3.5">
              Ideas don&apos;t build themselves. We do.
            </p>

            <p className="mt-2 max-w-lg text-[1.03rem] leading-[1.6] text-[#B7C0BA] [text-wrap:pretty] md:mt-2.5 md:text-[clamp(15px,1.15vw,17px)]">
              A community of curious minds, creative thinkers and ambitious builders turning
              imagination into working hardware, software and experimental technology.
            </p>
          </div>
        </div>

        <div
          ref={ctasRef}
          className="mt-3 grid w-full max-w-xl grid-cols-[1.12fr_1fr] items-stretch gap-2.5 sm:mt-6 sm:flex sm:w-auto sm:flex-wrap sm:items-center sm:gap-3"
        >
          <HeroMagnetic disabled={reducedMotion || isLow} className="min-w-0 sm:flex-none">
            <Link
              href="/activities"
              className="bc-hero-cta-primary group inline-flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded px-2.5 py-3 font-sans text-[13px] font-bold tracking-tight whitespace-nowrap transition-colors min-[390px]:text-[15px] sm:w-auto sm:gap-2.5 sm:px-6 sm:py-3.5 sm:font-mono sm:text-xs sm:uppercase sm:tracking-[0.14em]"
            >
              <Cpu className="hidden h-4 w-4 shrink-0 sm:inline-block" aria-hidden="true" />
              <span>ENTER THE WORKSHOP</span>
              <ArrowRight
                className="hidden h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 min-[412px]:inline-block"
                aria-hidden="true"
              />
            </Link>
          </HeroMagnetic>

          <HeroMagnetic disabled={reducedMotion || isLow} className="min-w-0 sm:flex-none">
            <Link
              href="/join"
              className="group inline-flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded border border-[rgba(243,241,234,0.3)] bg-[#12161A]/85 px-2.5 py-3 font-sans text-[13px] font-semibold tracking-tight whitespace-nowrap text-[#F3F1EA] backdrop-blur-sm transition-colors hover:border-[#E8672A] hover:text-[#FF8A4C] min-[390px]:text-[15px] sm:w-auto sm:px-6 sm:py-3.5 sm:font-mono sm:text-xs sm:uppercase sm:tracking-[0.14em]"
            >
              <span>BECOME A MEMBER</span>
              <ArrowRight
                className="hidden h-3.5 w-3.5 shrink-0 transition-transform duration-300 group-hover:translate-x-1 min-[412px]:inline-block"
                aria-hidden="true"
              />
            </Link>
          </HeroMagnetic>
        </div>
      </div>
    </section>
  );
}
