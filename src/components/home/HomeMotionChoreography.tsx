"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import "./home-motion.css";

const HEX_GLYPHS = "0123456789ABCDEF#/$";

/**
 * Coordinates GSAP reveals, circuit trace draws, blueprint clip-path wipes,
 * mono-font telemetry decrypts, sensor count-up readouts, and image depth parallax
 * across the home page sections below the hero.
 */
export function HomeMotionChoreography({
  children,
}: {
  children: React.ReactNode;
}) {
  const { reduceEffects } = useCinematic();
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reduceEffects || !rootRef.current) return;

    const root = rootRef.current;
    const isMobile = window.innerWidth < 1024;
    const revealed = new WeakSet<Element>();

    const dividers = Array.from(root.querySelectorAll<HTMLElement>("[data-home-divider]"));
    const circuitPaths = Array.from(root.querySelectorAll<SVGPathElement>("[data-circuit-draw]"));
    const headings = Array.from(root.querySelectorAll<HTMLElement>("[data-home-heading]"));
    const groups = Array.from(root.querySelectorAll<HTMLElement>("[data-home-stagger]"));
    const wipes = Array.from(root.querySelectorAll<HTMLElement>("[data-blueprint-wipe]"));
    const decrypts = Array.from(root.querySelectorAll<HTMLElement>("[data-decrypt]"));
    const countups = Array.from(root.querySelectorAll<HTMLElement>("[data-countup]"));
    const parallaxBoxes = Array.from(root.querySelectorAll<HTMLElement>("[data-home-parallax]"));

    const vh = window.innerHeight || 900;

    // Initial states ONLY for elements currently below the fold
    dividers.forEach((el) => {
      if (el.getBoundingClientRect().top > vh * 0.96) {
        gsap.set(el, { scaleX: 0 });
      } else {
        revealed.add(el);
      }
    });

    circuitPaths.forEach((p) => {
      if (p.getBoundingClientRect().top > vh * 0.96) {
        p.style.strokeDasharray = "100";
        p.style.strokeDashoffset = "100";
      } else {
        revealed.add(p);
      }
    });

    wipes.forEach((el) => {
      if (isMobile && el.getBoundingClientRect().top > vh * 0.96) {
        gsap.set(el, { clipPath: "inset(0 100% 0 0)" });
      } else {
        revealed.add(el);
      }
    });

    headings.forEach((el) => {
      if (el.getBoundingClientRect().top > vh * 0.96) {
        gsap.set(el, { opacity: 0, y: 20 });
      } else {
        revealed.add(el);
      }
    });

    groups.forEach((group) => {
      const cards = Array.from(group.querySelectorAll<HTMLElement>("[data-home-card]"));
      if (cards.length === 0) return;
      if (group.getBoundingClientRect().top > vh * 0.96) {
        gsap.set(cards, {
          opacity: 0,
          y: 24,
          rotateX: isMobile ? 7 : 0,
          transformPerspective: isMobile ? 900 : 0,
        });
      } else {
        revealed.add(group);
      }
    });

    const runDecrypt = (el: HTMLElement) => {
      const finalTxt = el.dataset.decrypt || el.textContent || "";
      if (!finalTxt) return;
      const totalFrames = 14;
      let frame = 0;
      const timer = window.setInterval(() => {
        frame++;
        const settleCount = Math.floor((frame / totalFrames) * finalTxt.length);
        let out = "";
        for (let i = 0; i < finalTxt.length; i++) {
          const ch = finalTxt[i];
          if (i < settleCount || ch === " " || ch === "·" || ch === "/") {
            out += ch;
          } else {
            out += HEX_GLYPHS[(i * 7 + frame * 3) % HEX_GLYPHS.length];
          }
        }
        el.textContent = out;
        if (frame >= totalFrames) {
          el.textContent = finalTxt;
          window.clearInterval(timer);
        }
      }, 28);
    };

    const runCountup = (el: HTMLElement) => {
      const target = Number(el.dataset.countup || "0");
      const suffix = el.dataset.countupSuffix || "";
      if (!Number.isFinite(target)) return;
      const obj = { val: 0 };
      gsap.to(obj, {
        val: target,
        duration: 0.95,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = `${Math.round(obj.val)}${suffix}`;
        },
      });
    };

    const revealElement = (el: HTMLElement) => {
      if (revealed.has(el)) return;
      revealed.add(el);

      if (el.hasAttribute("data-home-divider")) {
        gsap.to(el, {
          scaleX: 1,
          duration: 0.7,
          ease: "expo.inOut",
          overwrite: "auto",
        });
        return;
      }

      if (el.hasAttribute("data-circuit-draw")) {
        gsap.to(el, {
          strokeDashoffset: 0,
          duration: 1.0,
          ease: "power2.out",
          overwrite: "auto",
        });
        return;
      }

      if (el.hasAttribute("data-blueprint-wipe")) {
        gsap.to(el, {
          clipPath: "inset(0 0% 0 0)",
          duration: 0.85,
          ease: "expo.out",
          overwrite: "auto",
        });
        return;
      }

      if (el.hasAttribute("data-decrypt")) {
        runDecrypt(el);
        return;
      }

      if (el.hasAttribute("data-countup")) {
        runCountup(el);
        return;
      }

      if (el.hasAttribute("data-home-heading")) {
        gsap.to(el, {
          opacity: 1,
          y: 0,
          duration: 0.65,
          ease: "power3.out",
          overwrite: "auto",
        });
        return;
      }

      if (el.hasAttribute("data-home-stagger")) {
        const cards = el.querySelectorAll<HTMLElement>("[data-home-card]");
        if (cards.length > 0) {
          gsap.to(cards, {
            opacity: 1,
            y: 0,
            rotateX: 0,
            duration: 0.7,
            stagger: 0.07,
            ease: "power3.out",
            overwrite: "auto",
          });
        }
      }
    };

    const targets: HTMLElement[] = [
      ...dividers,
      ...(circuitPaths as unknown as HTMLElement[]),
      ...wipes,
      ...headings,
      ...groups,
      ...decrypts,
      ...countups,
    ];

    const observer =
      typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(
            (entries, obs) => {
              entries.forEach((entry) => {
                if (entry.isIntersecting) {
                  revealElement(entry.target as HTMLElement);
                  obs.unobserve(entry.target);
                }
              });
            },
            { rootMargin: "0px 0px -4% 0px", threshold: 0.01 }
          )
        : null;

    if (observer) {
      targets.forEach((el) => {
        if (!revealed.has(el)) observer.observe(el);
      });
    } else {
      targets.forEach(revealElement);
    }

    // Touch magnetic ripple on mobile cards
    const onPointerDown = (e: PointerEvent) => {
      if (!isMobile) return;
      const target = (e.target as Element | null)?.closest<HTMLElement>("[data-home-card]");
      if (!target) return;
      const rect = target.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = "bc-touch-ripple";
      ripple.style.left = `${e.clientX - rect.left}px`;
      ripple.style.top = `${e.clientY - rect.top}px`;
      target.style.position = target.style.position || "relative";
      target.appendChild(ripple);
      window.setTimeout(() => ripple.remove(), 520);
    };
    root.addEventListener("pointerdown", onPointerDown, { passive: true });

    let rafId = 0;
    const updateOnScroll = () => {
      rafId = 0;
      const winH = window.innerHeight || 900;

      for (const el of targets) {
        if (!revealed.has(el)) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= winH * 0.96) {
            revealElement(el);
            observer?.unobserve(el);
          }
        }
      }

      if (parallaxBoxes.length > 0) {
        const offsets: number[] = new Array(parallaxBoxes.length);
        for (let i = 0; i < parallaxBoxes.length; i++) {
          const rect = parallaxBoxes[i].getBoundingClientRect();
          const p = Math.min(
            1,
            Math.max(0, (winH - rect.top) / Math.max(1, winH + rect.height))
          );
          offsets[i] = (p - 0.5) * 28;
        }
        for (let i = 0; i < parallaxBoxes.length; i++) {
          parallaxBoxes[i].style.transform = `translate3d(0, ${offsets[i].toFixed(1)}px, 0)`;
        }
      }
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      root.removeEventListener("pointerdown", onPointerDown);
      observer?.disconnect();
      gsap.killTweensOf([...dividers, ...headings, ...wipes, ...root.querySelectorAll("[data-home-card]")]);
    };
  }, [reduceEffects]);

  return (
    <div ref={rootRef} className="bc-home-sections">
      {children}
    </div>
  );
}
