"use client";

import React, { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, Cpu } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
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
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const scheduleTick = () => {
    if (disabled || rafRef.current) return;
    const step = () => {
      const el = ref.current;
      if (!el || disabled) {
        rafRef.current = 0;
        return;
      }
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;
      currentRef.current.x += dx * 0.24;
      currentRef.current.y += dy * 0.24;

      if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        el.style.transform =
          currentRef.current.x === 0 && currentRef.current.y === 0
            ? ""
            : `translate3d(${currentRef.current.x.toFixed(1)}px, ${currentRef.current.y.toFixed(1)}px, 0)`;
        rafRef.current = 0;
        return;
      }

      el.style.transform = `translate3d(${currentRef.current.x.toFixed(1)}px, ${currentRef.current.y.toFixed(1)}px, 0)`;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (disabled || e.pointerType === "touch") return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    targetRef.current.x = Math.max(
      -12,
      Math.min(12, (e.clientX - (rect.left + rect.width / 2)) * 0.18)
    );
    targetRef.current.y = Math.max(
      -12,
      Math.min(12, (e.clientY - (rect.top + rect.height / 2)) * 0.18)
    );
    scheduleTick();
  };

  const onLeave = () => {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    scheduleTick();
  };

  return (
    <div
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      style={{ willChange: disabled ? undefined : "transform" }}
      className={className}
    >
      {children}
    </div>
  );
}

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

export function RoboticsHero({ tagline, intro }: { tagline?: string; intro?: string }) {
  const { resolvedTheme } = useTheme();
  const { preloaderActive } = useCinematic();
  const isLight = resolvedTheme === "light";
  const reducedMotion = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    () => false
  );

  const sectionRef = useRef<HTMLElement>(null);
  const mediaWrapRef = useRef<HTMLDivElement>(null);
  const parallaxLayerRef = useRef<HTMLDivElement>(null);
  const depthLayerRef = useRef<HTMLDivElement>(null);
  const contentWrapRef = useRef<HTMLDivElement>(null);
  const ctasRef = useRef<HTMLDivElement>(null);
  const line1MaskRef = useRef<HTMLSpanElement>(null);
  const line2MaskRef = useRef<HTMLSpanElement>(null);
  const line1Ref = useRef<HTMLSpanElement>(null);
  const line2Ref = useRef<HTMLSpanElement>(null);
  const burstFlashRef = useRef<HTMLDivElement>(null);
  const flareRef = useRef<HTMLDivElement>(null);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);
  const mobileVideoRef = useRef<HTMLVideoElement>(null);
  const pointerRef = useRef<HeroPointerRef>({ x: 0, y: 0 });
  const flashTimerRef = useRef<number | null>(null);
  const introPlayedRef = useRef(false);
  const preloaderActiveRef = useRef(preloaderActive);

  useEffect(() => {
    preloaderActiveRef.current = preloaderActive;
  }, [preloaderActive]);

  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(true);
  const [effectsReady, setEffectsReady] = useState(false);
  const [burstSignal, setBurstSignal] = useState(0);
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
    if (reducedMotion) return;
    if (burstFlashRef.current) {
      burstFlashRef.current.style.opacity = "1";
    }
    if (flareRef.current) {
      flareRef.current.style.opacity = "0.96";
      flareRef.current.style.transform = "scaleX(1.12)";
    }
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      if (burstFlashRef.current) {
        burstFlashRef.current.style.opacity = "0";
      }
      if (flareRef.current) {
        flareRef.current.style.opacity = "0.44";
        flareRef.current.style.transform = "scaleX(0.94)";
      }
    }, 220);
  }, [reducedMotion]);

  const handlePlacementBurst = useCallback(() => {
    setBurstSignal((s) => s + 1);
    triggerBurstFlash();
  }, [triggerBurstFlash]);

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

  // Pointer / cursor parallax: Light uses overscanned hero-bounds RAF lerp (+-12px/+-5px);
  // Dark restores original window pointer tracking + deviceorientation (shader/particles only, no DOM layer shift)
  useEffect(() => {
    const parallaxEl = parallaxLayerRef.current;
    const depthEl = depthLayerRef.current;

    if (!isLight) {
      if (parallaxEl) parallaxEl.style.transform = "";
      if (depthEl) depthEl.style.transform = "";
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
    }

    const section = sectionRef.current;
    if (reducedMotion || tierProfile.tier === "LOW" || !section || !parallaxEl) {
      if (parallaxEl) parallaxEl.style.transform = "";
      if (depthEl) depthEl.style.transform = "";
      return;
    }

    const isTouchDevice =
      window.matchMedia("(pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0;
    if (isTouchDevice) return;

    let targetX = 0;
    let targetY = 0;
    let curX = 0;
    let curY = 0;
    let rafId = 0;
    let activeLoop = false;

    const tick = () => {
      curX += (targetX - curX) * 0.08;
      curY += (targetY - curY) * 0.08;

      if (Math.abs(targetX - curX) < 0.002 && Math.abs(targetY - curY) < 0.002) {
        curX = targetX;
        curY = targetY;
        activeLoop = false;
        rafId = 0;
      } else {
        rafId = requestAnimationFrame(tick);
      }

      const imgDx = Math.max(-12, Math.min(12, -curX * 12));
      const imgDy = Math.max(-10, Math.min(10, -curY * 10));
      parallaxEl.style.transform =
        curX === 0 && curY === 0
          ? ""
          : `translate3d(${imgDx.toFixed(2)}px, ${imgDy.toFixed(2)}px, 0)`;

      if (depthLayerRef.current) {
        const dDx = Math.max(-5, Math.min(5, -curX * 5));
        const dDy = Math.max(-4, Math.min(4, -curY * 4));
        depthLayerRef.current.style.transform =
          curX === 0 && curY === 0
            ? ""
            : `translate3d(${dDx.toFixed(2)}px, ${dDy.toFixed(2)}px, 0)`;
      }

      pointerRef.current.x = curX;
      pointerRef.current.y = -curY;
    };

    const startTick = () => {
      if (!activeLoop) {
        activeLoop = true;
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const rect = section.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      targetX = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width) * 2 - 1));
      targetY = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height) * 2 - 1));
      startTick();
    };

    const onPointerLeave = () => {
      targetX = 0;
      targetY = 0;
      startTick();
    };

    section.addEventListener("pointermove", onPointerMove, { passive: true });
    section.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("blur", onPointerLeave);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      section.removeEventListener("pointermove", onPointerMove);
      section.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("blur", onPointerLeave);
    };
  }, [isLight, reducedMotion, tierProfile.tier]);

  // Preload fallback posters for zero-flash Light <-> Dark toggling
  useEffect(() => {
    const urls = [
      heroAssets.heroKeyframeLight ?? "/images/light/workshop/hero-workshop-16x9.webp",
      heroAssets.heroKeyframe,
    ].filter(Boolean) as string[];
    urls.forEach((src) => {
      const img = new window.Image();
      img.src = src;
    });
  }, []);

  // Coordinated intro choreography (StrictMode-safe with gsap.context) + RAF scroll-exit push
  useEffect(() => {
    if (reducedMotion || !sectionRef.current) return;
    let cancelled = false;
    let introStarted = false;
    let burstTimer = 0;
    let scrollRaf = 0;
    let wasScrolledOut = false;

    const masks = [line1MaskRef.current, line2MaskRef.current].filter(
      (m): m is HTMLSpanElement => Boolean(m)
    );
    const lines = [line1Ref.current, line2Ref.current].filter(
      (el): el is HTMLSpanElement => Boolean(el)
    );

    const ctx = gsap.context(() => {}, sectionRef);

    const clearToVisible = () => {
      masks.forEach((m) => {
        m.style.overflow = "visible";
      });
      if (lines.length > 0) {
        gsap.set(lines, { clearProps: "transform,opacity" });
      }
      if (ctasRef.current) {
        gsap.set(ctasRef.current, { clearProps: "transform,opacity" });
      }
    };

    const queueIntroPose = () => {
      if (introStarted || introPlayedRef.current) return;
      ctx.add(() => {
        masks.forEach((m) => {
          m.style.overflow = "visible";
        });
        if (ctasRef.current) {
          gsap.set(ctasRef.current, { y: 8 });
        }
      });
    };

    const runIntroTimeline = () => {
      if (cancelled || introStarted || introPlayedRef.current || !sectionRef.current) return;
      introStarted = true;

      ctx.add(() => {
        const tl = gsap.timeline({
          onComplete: () => {
            introPlayedRef.current = true;
            clearToVisible();
          },
        });

        if (mediaWrapRef.current) {
          tl.fromTo(
            mediaWrapRef.current,
            { scale: 1.04 },
            { scale: 1.0, clearProps: "transform", duration: 0.95, ease: "expo.out" },
            0
          );
        }

        masks.forEach((m) => {
          m.style.overflow = "visible";
        });

        if (ctasRef.current) {
          tl.fromTo(
            ctasRef.current,
            { y: 8 },
            {
              y: 0,
              clearProps: "transform",
              duration: 0.42,
              ease: "power3.out",
            },
            0.08
          );
        }
      });

      burstTimer = window.setTimeout(() => {
        if (!cancelled) {
          setBurstSignal((s) => s + 1);
          triggerBurstFlash();
        }
      }, 520);
    };

    const preloaderDone = Boolean(
      (window as unknown as { __bcPreloaderDone?: boolean }).__bcPreloaderDone
    );

    if (!preloaderActiveRef.current || preloaderDone) {
      runIntroTimeline();
    } else {
      queueIntroPose();
    }

    const onRevealing = () => runIntroTimeline();
    window.addEventListener("buildclub:loader-revealing", onRevealing, { once: true });
    window.addEventListener("buildclub:loader-docked", onRevealing, { once: true });
    const safetyTimer = window.setTimeout(() => {
      runIntroTimeline();
      clearToVisible();
    }, 2400);

    const applyExitScroll = () => {
      scrollRaf = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const total = Math.max(1, rect.height);
      const exitP = Math.min(1, Math.max(0, (72 - rect.top) / total));

      if (exitP > 0) {
        wasScrolledOut = true;
        if (mediaWrapRef.current) {
          const s = 1 + exitP * 0.09;
          const op = Math.max(0.24, 1 - exitP * 0.76);
          mediaWrapRef.current.style.transform = `scale(${s.toFixed(4)})`;
          mediaWrapRef.current.style.opacity = op.toFixed(3);
        }
        if (contentWrapRef.current) {
          const ty = -exitP * 42;
          const op = Math.max(0.28, 1 - exitP * 0.72);
          contentWrapRef.current.style.transform = `translate3d(0, ${ty.toFixed(1)}px, 0)`;
          contentWrapRef.current.style.opacity = op.toFixed(3);
        }
      } else if (wasScrolledOut) {
        wasScrolledOut = false;
        if (mediaWrapRef.current) {
          mediaWrapRef.current.style.transform = "";
          mediaWrapRef.current.style.opacity = "";
        }
        if (contentWrapRef.current) {
          contentWrapRef.current.style.transform = "";
          contentWrapRef.current.style.opacity = "";
        }
      }
    };

    const onScroll = () => {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(applyExitScroll);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      cancelled = true;
      window.removeEventListener("buildclub:loader-revealing", onRevealing);
      window.removeEventListener("buildclub:loader-docked", onRevealing);
      window.clearTimeout(safetyTimer);
      window.clearTimeout(burstTimer);
      if (scrollRaf) cancelAnimationFrame(scrollRaf);
      window.removeEventListener("scroll", onScroll);
      ctx.revert();
      clearToVisible();
    };
  }, [reducedMotion, triggerBurstFlash]);

  const activeKeyframe = isLight
    ? heroAssets.heroKeyframeLight ?? "/images/light/workshop/hero-workshop-16x9.webp"
    : heroAssets.heroKeyframe;
  const activeDepth = isLight ? heroAssets.heroDepthLight : heroAssets.heroDepth;
  const activeMobileKeyframe = isLight
    ? heroAssets.heroKeyframeMobileLight ?? "/images/light/workshop/hero-workshop-9x16.webp"
    : heroAssets.heroKeyframeMobile;

  const hasDesktopKeyframe = Boolean(activeKeyframe);
  const hasDesktopDepth = Boolean(activeKeyframe && activeDepth);
  const hasMobileKeyframe = Boolean(activeMobileKeyframe);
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

  const desktopPoster =
    activeKeyframe ??
    (isLight
      ? "/images/light/workshop/hero-workshop-16x9.webp"
      : "/images/workshop/hero-workshop-16x9.webp");
  const mobilePoster =
    activeMobileKeyframe ??
    (isLight
      ? "/images/light/workshop/hero-workshop-9x16.webp"
      : "/images/workshop/hero-workshop-9x16.webp");
  const activeRun = inView && tabVisible && !reducedMotion;

  const posterAlt =
    "Matte-black 6-axis industrial robotic arm assembling a glowing circuit board inside BUILD CLUB";
  const { props: desktopImgProps } = getImageProps({
    src: desktopPoster,
    alt: posterAlt,
    fill: true,
    priority: true,
    sizes: isLight ? "108vw" : "100vw",
    quality: 80,
  });
  const { props: mobileImgProps } = getImageProps({
    src: mobilePoster,
    alt: posterAlt,
    fill: true,
    priority: true,
    sizes: isLight ? "108vw" : "100vw",
    quality: 80,
  });

  const [webglReady, setWebglReady] = useState(false);

  // Defer 2D particles briefly after first paint, and defer Three.js shader mount until browser idle / pointer interaction so LCP & TBT stay fast
  useEffect(() => {
    if (reducedMotion) return;
    let timer = 0;
    let glTimer = 0;
    const activateFx = () => setEffectsReady(true);
    const activateGl = () => setWebglReady(true);

    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === "function") {
      const id = w.requestIdleCallback(activateFx, { timeout: 200 });
      glTimer = window.setTimeout(activateGl, 1400);
      const sec = sectionRef.current;
      sec?.addEventListener("pointerenter", activateGl, { once: true, passive: true });
      return () => {
        w.cancelIdleCallback?.(id);
        window.clearTimeout(glTimer);
        sec?.removeEventListener("pointerenter", activateGl);
      };
    }
    timer = window.setTimeout(activateFx, 90);
    glTimer = window.setTimeout(activateGl, 1400);
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(glTimer);
    };
  }, [reducedMotion]);

  // Fallback readiness notification when WebGL depth shader isn't mounted (mobile, low-tier, video, reduced-motion)
  useEffect(() => {
    if (useDesktopDepthShader || useProceduralArm) return;
    if (typeof window === "undefined") return;
    (window as unknown as { __bcHeroReady?: boolean }).__bcHeroReady = true;
    window.dispatchEvent(new CustomEvent("buildclub:hero-ready"));
  }, [useDesktopDepthShader, useProceduralArm]);

  return (
    <section
      ref={sectionRef}
      data-hero-root="true"
      aria-label="BUILD CLUB Workshop Hero"
      className="bc-hero relative flex h-auto min-h-[580px] items-start overflow-hidden bg-background pt-5 pb-44 sm:pb-52 dark:h-[calc(100svh-64px)] dark:min-h-[540px] dark:items-stretch dark:bg-[#07090B] dark:pt-4 dark:pb-[max(36px,calc(env(safe-area-inset-bottom,0px)+28px))] md:h-auto md:min-h-[calc(100svh-72px)] md:items-center md:py-[clamp(36px,5vh,64px)] dark:md:h-auto dark:md:min-h-[calc(100svh-72px)] dark:md:items-center dark:md:py-[clamp(36px,5vh,64px)]"
    >
      {/* LAYER 1: MEDIA FRAME */}
      <div
        ref={mediaWrapRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      >
        {/* Inner Parallax Layer: overscanned (-5%) in Light; full-bleed inset-0 in Dark */}
        <div
          ref={parallaxLayerRef}
          className={`pointer-events-none absolute overflow-hidden ${
            isLight ? "-inset-[5%]" : "inset-0"
          }`}
          style={{ willChange: isLight ? "transform" : undefined }}
        >
          <picture>
            <source media="(min-width: 768px)" srcSet={desktopImgProps.srcSet} sizes={desktopImgProps.sizes} />
            <img
              {...mobileImgProps}
              alt={posterAlt}
              loading="eager"
              fetchPriority="high"
              decoding="sync"
              className={`bc-hero-grade object-cover object-[52%_100%] ${
                isLight ? "md:object-[58%_46%]" : "md:object-[62%_44%]"
              } ${
                useMobileDolly
                  ? "max-md:bc-hero-dolly"
                  : isLight
                  ? "max-md:scale-[1.03]"
                  : "max-md:scale-[1.04]"
              } ${
                useDesktopDolly
                  ? "md:bc-hero-dolly"
                  : isLight
                  ? "md:scale-[1.03]"
                  : "md:scale-[1.04]"
              }`}
            />
          </picture>

          {/* Foreground Blurred PCB Depth Layer (Dark theme only) */}
          {!reducedMotion && !isLight && (
            <div
              ref={depthLayerRef}
              className="pointer-events-none absolute inset-0"
            >
              <Image
                src="/images/workshop/pcb-foreground-blur.webp"
                alt=""
                fill
                sizes="100vw"
                className="bc-hero-fg-pcb pointer-events-none object-cover object-bottom opacity-45 mix-blend-screen"
              />
            </div>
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
                  className="bc-hero-grade absolute inset-0 hidden h-full w-full scale-[1.06] object-cover object-[58%_46%] transition-opacity duration-[800ms] md:block"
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
              className="bc-hero-grade absolute inset-0 block h-full w-full scale-[1.06] object-cover object-bottom md:hidden"
            >
              <source src={mobileVideo} type="video/mp4" />
            </video>
          )}

          {webglReady && (useDesktopDepthShader || useProceduralArm) && (
            <div className="absolute inset-0 hidden md:block">
              <HeroMediaCanvas
                mode={useDesktopDepthShader ? "depth" : "procedural"}
                isLight={isLight}
                keyframeSrc={activeKeyframe}
                depthSrc={activeDepth}
                active={activeRun}
                dprMax={tierProfile.dprMax}
                allowPostprocessing={tierProfile.allowPostprocessing}
                allowDepthBlur={tierProfile.allowDepthBlur && !isLight}
                allowChromaticAberration={tierProfile.allowChromaticAberration}
                particleScale={tierProfile.particleScale}
                pointerRef={pointerRef}
                onPlacementBurst={handlePlacementBurst}
              />
            </div>
          )}
        </div>

        {/* STATIC Wrapper for Fade/Scrim Gradient & Vignette Overlays (never shifts on cursor move) */}
        <div className="pointer-events-none absolute inset-0 z-[1]">
          <div className="bc-hero-scrim-desktop absolute inset-0 hidden md:block" />
          <div className="bc-hero-scrim-mobile absolute inset-0 md:hidden" />
          <div className="bc-hero-vignette absolute inset-0" />
        </div>
      </div>

      {/* LAYER 2: LIGHT (God-Rays, Pulsing Rim, Flickering Teal Fill, Reactive Burst Flare) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[2] overflow-hidden">
        <div className="bc-hero-godrays absolute -top-16 -right-12 h-[85%] w-[68%]" />
        <div className="bc-hero-teal-fill absolute inset-0" />
        <div
          ref={burstFlashRef}
          className="bc-hero-burst-flash absolute inset-0"
          style={{ opacity: 0 }}
        />
        <div
          ref={flareRef}
          className="bc-hero-flare absolute top-[66%] right-[12%] h-[3px] w-[58%] transition-[opacity,transform] duration-300 md:top-[55%] md:right-[6%] md:w-[46%]"
          style={{
            opacity: 0.44,
            transform: "scaleX(0.94)",
          }}
        />
      </div>

      {/* LAYER 3: LIGHTWEIGHT WORKSHOP ATMOSPHERE CANVAS */}
      {effectsReady && !reducedMotion && !useProceduralArm && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-[4]">
          <WorkshopAtmosphereCanvas
            active={activeRun}
            isMobile={tierProfile.isMobile}
            isLight={isLight}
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
        className="bc-hero-bottom-dissolve pointer-events-none absolute inset-x-0 bottom-0 z-[14] h-16 md:h-20"
      />

      {/* LAYER 5: CONTENT */}
      <div
        ref={contentWrapRef}
        className="relative z-20 mx-auto flex w-full max-w-[1480px] flex-col justify-start gap-3 px-4 dark:max-w-[1360px] dark:justify-between dark:gap-0 dark:px-[clamp(16px,4vw,48px)] md:block md:pl-[clamp(16px,2vw,28px)] md:pr-[clamp(16px,4vw,48px)] dark:md:pl-[clamp(16px,4vw,48px)]"
      >
        <div className="flex max-w-xl flex-col items-start md:contents">
          <div>
            <p className="font-mono text-xs font-semibold uppercase tracking-[0.18em] text-accent-secondary dark:text-[#B6F23A] sm:text-[13px]">
              BUILD CLUB WORKSHOP
            </p>

            <h1 className="bc-hero-h1 mt-1.5 font-display font-extrabold tracking-[-0.03em] text-text-primary dark:font-bold dark:tracking-[-0.04em] dark:text-[#F3F1EA] md:mt-3">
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

            <p className="mt-2.5 font-display text-[1.32rem] leading-[1.2] font-semibold tracking-tight text-text-primary/95 dark:mt-2 dark:text-[1.28rem] dark:text-[#F3F1EA]/95 sm:text-2xl md:mt-3.5">
              {tagline || "Ideas don't build themselves. We do."}
            </p>

            <p className="mt-2 max-w-[24rem] text-[1.02rem] leading-[1.55] text-text-secondary dark:max-w-lg dark:text-[1.03rem] dark:leading-[1.6] dark:text-[#B7C0BA] [text-wrap:pretty] md:mt-2.5 md:max-w-lg md:text-[clamp(15px,1.1vw,18px)] dark:md:text-[clamp(15px,1.15vw,17px)]">
              {intro ||
                "A community of curious minds, creative thinkers and ambitious builders turning imagination into working hardware, software and experimental technology."}
            </p>
          </div>
        </div>

        <div
          ref={ctasRef}
          className="mt-0 grid w-full max-w-md grid-cols-[1.12fr_1fr] items-stretch gap-2.5 dark:mt-3 dark:max-w-xl sm:mt-6 sm:flex sm:w-auto sm:max-w-none sm:flex-wrap sm:items-center sm:gap-3"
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
              className="bc-hero-cta-secondary group inline-flex min-h-[52px] w-full items-center justify-center gap-1.5 rounded border px-2.5 py-3 font-sans text-[13px] font-semibold tracking-tight whitespace-nowrap transition-colors min-[390px]:text-[15px] sm:w-auto sm:px-6 sm:py-3.5 sm:font-mono sm:text-xs sm:uppercase sm:tracking-[0.14em]"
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
