"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/ui/Magnetic";
import { cn } from "@/lib/utilities/cn";

export function SiteFooter() {
  const { reduceEffects } = useCinematic();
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
      {/* Rising Bottom-Edge Forge Ember Atmosphere */}
      {!reduceEffects && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-25">
          <CinematicImage
            src="/images/footer-embers.webp"
            alt=""
            fill
            sizes="100vw"
            className="object-cover object-bottom mix-blend-lighten"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(11,15,14,0.92) 0%, rgba(11,15,14,0.55) 65%, rgba(224,101,47,0.22) 100%)",
            }}
          />
        </div>
      )}

      {/* End-Credits Giant Outlined Wordmark + Next Build CTA */}
      <div className="relative border-b border-border bg-surface-secondary/75 py-[clamp(48px,7vw,96px)]">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-[clamp(16px,4vw,48px)]">
          {/* Giant Outlined BUILD CLUB Title that Ignites Copper on Scroll */}
          <div aria-hidden="true" className="overflow-hidden select-none">
            <p
              className={cn(
                "font-display text-[clamp(52px,11vw,152px)] font-bold uppercase leading-[0.88] tracking-[-0.04em] transition-all duration-700",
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
              <p className="font-display text-[clamp(28px,4vw,54px)] font-bold leading-[0.98] tracking-tight text-soft-white [text-wrap:balance]">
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
      <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-[clamp(16px,4vw,48px)] py-12 md:grid-cols-12">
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

          <p className="max-w-sm text-sm leading-relaxed text-titanium [text-wrap:pretty]">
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
            Events Schedule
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
            Engineering Journal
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
            WORKSHOP LOCATION
          </span>
          <span className="text-sm text-titanium">
            Vishnupur, Bhimavaram, West Godavari, Andhra Pradesh 534202
          </span>
        </Reveal>
      </div>

      {/* Bottom Legal & Copyright Strip */}
      <div className="relative border-t border-border bg-surface-secondary/50 py-4">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-[clamp(16px,4vw,48px)] font-mono text-[11px] text-text-muted">
          <span>© 2026 BUILD CLUB · THE FORGE FILM</span>
          <span>Bhimavaram, Andhra Pradesh</span>
        </div>
      </div>
    </footer>
  );
}
