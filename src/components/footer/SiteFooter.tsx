"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Power } from "lucide-react";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Reveal } from "@/components/motion/Reveal";
import { Magnetic } from "@/components/ui/Magnetic";
import { useSiteChrome } from "@/components/site/SiteChromeProvider";
import { isNavHrefVisible } from "@/lib/data/launch-mode";
import { cn } from "@/lib/utilities/cn";

export function SiteFooter() {
  const { reduceEffects } = useCinematic();
  const { sections, address, footerBlurb, contactEmail, socialLinks } = useSiteChrome();
  const footerRef = useRef<HTMLElement>(null);
  const [litWordmark, setLitWordmark] = useState(false);

  useEffect(() => {
    const el = footerRef.current;
    if (reduceEffects || !el || typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) {
          setLitWordmark(entries[0].isIntersecting);
        }
      },
      { threshold: 0.04 }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
    };
  }, [reduceEffects]);

  const isLit = reduceEffects || litWordmark;

  return (
    <footer
      id="site-footer"
      ref={footerRef}
      className="relative z-10 scroll-mt-[76px] overflow-hidden border-t border-border bg-background text-text-primary transition-colors duration-300"
    >
      {/* Atmosphere Backdrop (Token-driven studio / embers tint) */}
      {!reduceEffects && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <CinematicImage
            src="/images/dark/footer-embers.webp"
            alt=""
            fill
            sizes="100vw"
            className="hidden object-cover object-bottom opacity-25 mix-blend-lighten dark:block"
          />
          <CinematicImage
            src="/images/light/workshop/hero-workshop-16x9.webp"
            alt=""
            fill
            sizes="100vw"
            className="block object-cover object-center opacity-12 dark:hidden"
          />
          <div
            className="absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, color-mix(in srgb, var(--background) 92%, transparent) 0%, color-mix(in srgb, var(--background) 74%, transparent) 65%, color-mix(in srgb, var(--accent) 16%, var(--background)) 100%)",
            }}
          />
        </div>
      )}

      {/* Workshop Status Strip */}
      <div className="relative border-b border-border bg-surface-secondary/95 py-3 transition-colors duration-300">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-2 px-[clamp(16px,4vw,48px)] font-mono text-xs">
          <div className="flex items-center gap-2">
            <Power
              className={cn(
                "h-3.5 w-3.5 transition-colors duration-500",
                isLit ? "text-accent-secondary" : "text-text-secondary"
              )}
              aria-hidden="true"
            />
            <span
              className={cn(
                "font-medium transition-colors duration-500",
                isLit ? "text-accent-secondary" : "text-text-secondary"
              )}
            >
              Student Robotics &amp; IoT Workshop
            </span>
          </div>
          <span className="h-1.5 w-16 overflow-hidden rounded-full bg-border">
            <span
              className={cn(
                "block h-full transition-all duration-700",
                isLit ? "w-full" : "w-1/4"
              )}
              style={{
                backgroundImage:
                  "linear-gradient(90deg, var(--accent) 0%, var(--accent-secondary) 100%)",
              }}
            />
          </span>
        </div>
      </div>

      {/* Outlined BUILD CLUB Watermark + Next Build CTA */}
      <div className="atelier-grid relative border-b border-border bg-surface/85 py-6 transition-colors duration-300 sm:py-8">
        <div className="mx-auto flex max-w-[1360px] flex-col gap-4 px-[clamp(16px,4vw,48px)] md:gap-5">
          <div aria-hidden="true" className="overflow-visible select-none">
            <p
              data-lit="true"
              data-text="BUILD CLUB"
              className="bc-footer-outline relative inline-block font-display text-[clamp(44px,10.5vw,148px)] font-bold uppercase leading-[0.88] tracking-[-0.04em]"
            >
              BUILD CLUB
            </p>
          </div>

          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <Reveal className="flex flex-col gap-2">
              <p className="font-display text-[clamp(24px,4vw,52px)] font-bold leading-[1.02] tracking-tight text-text-primary [text-wrap:balance]">
                THE END? NO,
                <br />
                <span className="copper-edge-text text-accent-text">
                  THE NEXT BUILD STARTS HERE.
                </span>
              </p>
            </Reveal>

            <Magnetic>
              <Link
                href="/join"
                data-cursor="ENTER"
                className="anamorphic-btn group inline-flex w-fit items-center gap-3 rounded border border-accent bg-accent px-7 py-3.5 font-mono text-xs font-bold uppercase tracking-widest text-on-accent transition-all hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
                style={{ boxShadow: "var(--shadow-copper)" }}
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

      {/* Footer Directory Grid */}
      <div className="relative mx-auto grid max-w-[1360px] grid-cols-1 gap-6 px-[clamp(16px,4vw,48px)] py-7 md:grid-cols-12 md:gap-8 md:py-9">
        <Reveal delay={0.02} className="flex flex-col gap-3.5 md:col-span-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-12 shrink-0 items-center justify-center rounded border border-border-strong bg-surface px-1.5">
              <BrandLogo variant="mono" tone="auto" decorative className="h-7 w-auto" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-lg font-bold tracking-tight text-text-primary">
                BUILD CLUB
              </span>
              <span className="font-mono text-xs uppercase tracking-wider text-text-secondary">
                Student Engineering Workshop
              </span>
            </div>
          </div>

          <p className="max-w-sm text-sm leading-relaxed text-text-secondary [text-wrap:pretty]">
            {footerBlurb}
          </p>

          <p className="font-mono text-xs tracking-wide text-text-secondary">
            Vishnu Institute of Technology, Bhimavaram
          </p>
        </Reveal>

        <div className="grid grid-cols-2 gap-6 md:contents">
          <Reveal delay={0.08} className="flex flex-col gap-2.5 pb-1 md:col-span-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary">
              Workshop
            </span>
            <Link
              href="/about"
              className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
            >
              About
            </Link>
            {isNavHrefVisible("/activities", sections) && (
              <Link
                href="/activities"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Activities
              </Link>
            )}
            {isNavHrefVisible("/events", sections) && (
              <Link
                href="/events"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Events
              </Link>
            )}
            {isNavHrefVisible("/projects", sections) && (
              <Link
                href="/projects"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Projects
              </Link>
            )}
            {isNavHrefVisible("/team", sections) && (
              <Link
                href="/team"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Team
              </Link>
            )}
          </Reveal>

          <Reveal delay={0.14} className="flex flex-col gap-2.5 pb-1 md:col-span-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary">
              Explore
            </span>
            {isNavHrefVisible("/gallery", sections) && (
              <Link
                href="/gallery"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Gallery
              </Link>
            )}
            {isNavHrefVisible("/journal", sections) && (
              <Link
                href="/journal"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Journal
              </Link>
            )}
            {isNavHrefVisible("/announcements", sections) && (
              <Link
                href="/announcements"
                className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
              >
                Announcements
              </Link>
            )}
            <Link
              href="/join"
              className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
            >
              Join Us
            </Link>
            <Link
              href="/contact"
              className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
            >
              Contact
            </Link>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="flex flex-col gap-2.5 pb-1 md:col-span-3">
          <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary">
            Workshop Location
          </span>
          <span className="text-sm leading-relaxed text-text-secondary">
            {address}
          </span>
          {contactEmail && (
            <a href={`mailto:${contactEmail}`} className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary">
              {contactEmail}
            </a>
          )}
          {socialLinks.length > 0 && (
            <div className="flex flex-wrap gap-x-4 gap-y-1">
              {socialLinks.map((social) => (
                <a
                  key={social.label}
                  href={social.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-fit rounded py-0.5 text-sm text-text-secondary transition-colors hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
                >
                  {social.label}
                </a>
              ))}
            </div>
          )}
        </Reveal>
      </div>

      {/* Bottom Legal & Copyright Strip */}
      <div className="relative border-t border-border bg-surface-secondary/95 py-4 pb-[calc(18px+env(safe-area-inset-bottom,0px))] transition-colors duration-300">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-[clamp(16px,4vw,48px)] font-mono text-xs text-text-secondary">
          <span>© {new Date().getFullYear()} BUILD CLUB · Vishnu Institute of Technology</span>
          <span>Bhimavaram, Andhra Pradesh</span>
        </div>
      </div>
    </footer>
  );
}
