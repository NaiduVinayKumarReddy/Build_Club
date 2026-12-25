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
  const isAdminRoute = pathname?.startsWith("/admin") ?? false;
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
    if (reduceEffects || isAdminRoute) return;
    const isCoarsePointer =
      window.matchMedia("(pointer: coarse)").matches ||
      navigator.maxTouchPoints > 0;
    if (isCoarsePointer) return;

    gsap.registerPlugin(ScrollTrigger);
    const lenis = new Lenis({
      duration: 0.8,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.25,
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

    // Sync Home / End keys with Lenis targetScroll so Lenis's smooth RAF loop doesn't fight native jumps
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || lockedRef.current) return;
      if (e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      if (e.key !== "Home" && e.key !== "End") return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === "INPUT" ||
        tag === "TEXTAREA" ||
        tag === "SELECT" ||
        target?.isContentEditable
      ) {
        return;
      }

      e.preventDefault();
      if (e.key === "Home") {
        lenis.scrollTo(0, { immediate: true });
      } else {
        const maxY = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        lenis.scrollTo(maxY, { immediate: true });
      }
      ScrollTrigger.update();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisRef.current = null;
      ScrollTrigger.getAll().forEach((trigger) => trigger.kill());
    };
  }, [reduceEffects, isAdminRoute]);

  // Single clean ScrollTrigger refresh on route navigation
  useEffect(() => {
    if (reduceEffects || isAdminRoute) return;
    const id = requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => cancelAnimationFrame(id);
  }, [pathname, reduceEffects, isAdminRoute]);

  return null;
}
