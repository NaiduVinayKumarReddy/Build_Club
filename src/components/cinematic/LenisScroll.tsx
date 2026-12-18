"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCinematic } from "./CinematicProvider";

export function LenisScroll() {
  const { reduceEffects, scrollLocked } = useCinematic();
  const pathname = usePathname();
  const lenisRef = useRef<Lenis | null>(null);
  const lockedRef = useRef(scrollLocked);

  useEffect(() => {
    lockedRef.current = scrollLocked;
    const lenis = lenisRef.current;
    if (!lenis) return;
    if (scrollLocked) {
      lenis.stop();
    } else {
      lenis.start();
    }
  }, [scrollLocked]);

  useEffect(() => {
    if (reduceEffects) return;

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      duration: 1.05,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.35,
    });
    lenisRef.current = lenis;

    if (lockedRef.current) {
      lenis.stop();
    }

    lenis.on("scroll", ScrollTrigger.update);

    const tick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [reduceEffects]);

  // Single clean ScrollTrigger refresh on route navigation
  useEffect(() => {
    if (reduceEffects) return;
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, reduceEffects]);

  return null;
}
