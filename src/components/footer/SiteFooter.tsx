"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/ui/Magnetic";
import { playUiTickSound } from "@/lib/audio/forge-audio";
import { cn } from "@/lib/utilities/cn";

export function SiteFooter() {
  const { reduceEffects, soundEnabled } = useCinematic();
  const footerRef = useRef<HTMLElement>(null);
  const [litWordmark, setLitWordmark] = useState(false);

  useEffect(() => {
    if (reduceEffects || !footerRef.current) return;
    gsap.registerPlugin(ScrollTrigger);

    const trigger = ScrollTrigger.create({
      trigger: footerRef.current,
      start: "top 82%",
      onEnter: () => setLitWordmark(true),
      onLeaveBack: () => setLitWordmark(false),
    });

    return () => {
      trigger.kill();
    };
  }, [reduceEffects]);

  const isLit = reduceEffects || litWordmark;

  return (
    <footer
      ref={footerRef}
      className="cv-auto relative z-10 overflow-hidden border-t border-border bg-obsidian text-text-primary"
    >
      {/* Rising Bottom-Edge Forge Ember Glow */}
      {!reduceEffects && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-0 bottom-0 left-0 h-56 opacity-45"
          style={{
            background:
              "radial-gradient(ellipse at 50% 105%, rgba(224,101,47,0.32) 0%, rgba(23,34,33,0.18) 45%, transparent 75%)",
          }}
        />
      )}

      {/* End-Credits Giant Outlined Wordmark + Next Build CTA */}
      <div className="relative border-b border-border bg-surface-secondary/75 py-16 lg:py-20">
        <div className="mx-auto flex max-w-[1440px] flex-col gap-10 px-4 sm:px-6 lg:px-8">
          {/* Giant Outlined BUILD CLUB Title that Ignites Copper on Scroll */}
          <div aria-hidden="true" className="overflow-hidden select-none">
            <p
              className={cn(
                "font-display text-[56px] font-bold uppercase leading-[0.88] tracking-[-0.04em] transition-all duration-700 sm:text-[104px] lg:text-[148px]",
                isLit ? "opacity-100" : "opacity-30"
              )}
              style={{
                color: "transparent",
                WebkitTextStroke: isLit
                  ? "1.5px rgba(255, 138, 76, 0.85)"
                  : "1.5px rgba(183, 192, 186, 0.3)",
                textShadow: isLit ? "0 0 42px rgba(224, 101, 47, 0.28)" : "none",
              }}
            >
              BUILD CLUB
            </p>
          </div>

          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <Reveal className="flex flex-col gap-3">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.22em] text-accent-secondary">
                <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary" />
                <span>END CREDITS // POST-CREDITS SCENE</span>
              </div>
              <p className="font-display text-3xl font-bold leading-[0.98] tracking-tight text-soft-white sm:text-5xl">
                THE END? NO,
                <br />
                <span className="copper-edge-text text-accent">
                  THE NEXT BUILD STARTS HERE.
                </span>
              </p>
            </Reveal>

            <Magnetic>
              <Link
                href="/join"
                data-cursor="ENTER"
                onClick={() => playUiTickSound(soundEnabled)}
                className="anamorphic-btn group inline-flex w-fit items-center gap-3 rounded border border-accent bg-accent px-8 py-4 font-mono text-xs font-bold uppercase tracking-widest text-obsidian transition-all hover:bg-accent-hover shadow-[0_12px_32px_-8px_rgba(224,101,47,0.5)]"
              >
                <span>JOIN US</span>
                <ArrowUpRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
              </Link>
            </Magnetic>
          </div>
        </div>
      </div>

      {/* Staggered Rolling Credits Directory */}
      <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-12 lg:px-8">
        <Reveal delay={0.02} className="flex flex-col gap-4 md:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border-strong bg-surface">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#E0652F" strokeWidth="1.8" />
                <circle cx="12" cy="12" r="2.2" fill="#C6F24E" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold tracking-tight text-soft-white">
                BUILD CLUB
              </span>
              <span className="font-mono text-[11px] uppercase tracking-wider text-titanium">
                THE MAKERS&apos; STUDIO
              </span>
            </div>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-titanium">
            An independent student engineering community turning curiosity into working
            hardware, software, robotics, and experimental technology.
          </p>

          <p className="font-mono text-xs tracking-wide text-text-muted">
            Affiliated institution: Vishnu Institute of Technology, Bhimavaram
          </p>
        </Reveal>

        <Reveal delay={0.08} className="flex flex-col gap-2.5 md:col-span-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-text-muted">
            ATELIER
          </span>
          <Link href="/about" className="text-sm text-titanium transition-colors hover:text-accent">
            Philosophy &amp; About
          </Link>
          <Link href="/activities" className="text-sm text-titanium transition-colors hover:text-accent">
            Workshop Activities
          </Link>
          <Link href="/events" className="text-sm text-titanium transition-colors hover:text-accent">
            Events Control Room
          </Link>
          <Link href="/projects" className="text-sm text-titanium transition-colors hover:text-accent">
            Projects Archive
          </Link>
          <Link href="/team" className="text-sm text-titanium transition-colors hover:text-accent">
            The Cast (Team)
          </Link>
        </Reveal>

        <Reveal delay={0.14} className="flex flex-col gap-2.5 md:col-span-2">
          <span className="font-mono text-[11px] uppercase tracking-widest text-text-muted">
            ARCHIVE
          </span>
          <Link href="/gallery" className="text-sm text-titanium transition-colors hover:text-accent">
            Visual Gallery
          </Link>
          <Link href="/journal" className="text-sm text-titanium transition-colors hover:text-accent">
            Engineering Logbook
          </Link>
          <Link href="/announcements" className="text-sm text-titanium transition-colors hover:text-accent">
            Notices &amp; Bulletins
          </Link>
          <Link href="/join" className="text-sm text-titanium transition-colors hover:text-accent">
            Join BUILD CLUB
          </Link>
          <Link href="/contact" className="text-sm text-titanium transition-colors hover:text-accent">
            Contact Desk
          </Link>
        </Reveal>

        <Reveal delay={0.2} className="flex flex-col gap-2.5 md:col-span-3">
          <span className="font-mono text-[11px] uppercase tracking-widest text-text-muted">
            COORDINATES &amp; PORTAL
          </span>
          <span className="font-mono text-xs text-soft-white tabular-nums">
            16.54° N, 81.52° E
          </span>
          <span className="text-sm text-titanium">
            Vishnupur, Bhimavaram, West Godavari, AP 534202
          </span>
          <span className="font-mono text-xs text-text-muted">
            [Placeholder: buildclub@vishnu.edu.in]
          </span>
          <Link
            href="/admin/login"
            className="mt-2 inline-flex w-fit items-center gap-1 rounded border border-border bg-surface px-3 py-1.5 font-mono text-[11px] text-titanium transition-colors hover:border-accent-secondary hover:text-accent-secondary"
          >
            COORDINATOR PORTAL →
          </Link>
        </Reveal>
      </div>

      {/* Bottom Legal & Copyright Strip */}
      <div className="relative border-t border-border bg-surface-secondary/50 py-4">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-4 font-mono text-[11px] text-text-muted sm:px-6 lg:px-8">
          <span>© 2026 BUILD CLUB · THE FORGE FILM</span>
          <span>Affiliated institution: Vishnu Institute of Technology, Bhimavaram</span>
        </div>
      </div>
    </footer>
  );
}
