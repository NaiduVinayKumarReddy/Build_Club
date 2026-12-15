"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUpRight, EyeOff, Menu, Sparkles, Volume2, VolumeX, X } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Magnetic } from "@/components/ui/Magnetic";
import { playUiTickSound } from "@/lib/audio/forge-audio";
import { cn } from "@/lib/utilities/cn";

const PRIMARY_NAV = [
  { href: "/", label: "HOME" },
  { href: "/about", label: "ABOUT" },
  { href: "/activities", label: "ACTIVITIES" },
  { href: "/events", label: "EVENTS" },
  { href: "/projects", label: "PROJECTS" },
  { href: "/team", label: "TEAM" },
  { href: "/gallery", label: "GALLERY" },
  { href: "/journal", label: "JOURNAL" },
];

const EXTRA_MOBILE_NAV = [
  { href: "/announcements", label: "ANNOUNCEMENTS" },
  { href: "/contact", label: "CONTACT" },
];

export function SiteHeader() {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const {
    reduceEffects,
    toggleReduceEffects,
    soundEnabled,
    toggleSound,
    setCursorMode,
  } = useCinematic();

  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDrawerOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [drawerOpen]);

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border/90 bg-obsidian/92">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-3 px-4 sm:px-6 lg:h-[74px] lg:px-8">
          {/* Brand Emblem */}
          <Link
            href="/"
            onMouseEnter={() => setCursorMode("link")}
            onMouseLeave={() => setCursorMode("default")}
            onClick={() => playUiTickSound(soundEnabled)}
            className="group flex items-center gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-secondary"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded border border-border-strong bg-surface transition-colors duration-150 group-hover:border-accent">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path
                  d="M12 2L21 7V17L12 22L3 17V7L12 2Z"
                  stroke="#E0652F"
                  strokeWidth="1.8"
                />
                <path
                  d="M12 2V12M12 12L21 7M12 12L3 7M12 12V22"
                  stroke="#B7C0BA"
                  strokeWidth="1.4"
                />
                <circle cx="12" cy="12" r="2.2" fill="#C6F24E" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-base font-bold tracking-tight text-soft-white lg:text-lg">
                BUILD CLUB
              </span>
              <span className="hidden font-mono text-[10px] uppercase tracking-widest text-titanium sm:block">
                ATELIER // THE MAKERS&apos; STUDIO
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex">
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setCursorMode("link")}
                  onMouseLeave={() => setCursorMode("default")}
                  onClick={() => playUiTickSound(soundEnabled)}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative px-2.5 py-2 font-mono text-[11px] font-medium tracking-wider transition-colors duration-150 xl:px-3",
                    active ? "text-soft-white" : "text-titanium hover:text-soft-white"
                  )}
                >
                  <span>{item.label}</span>
                  {active && (
                    <motion.span
                      layoutId="nav-active-rail"
                      className="absolute right-2 bottom-0 left-2 h-[2px] bg-accent-secondary"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Right HUD Controls & CTA */}
          <div className="flex items-center gap-2">
            {/* REDUCE FX Accessibility Toggle */}
            <button
              type="button"
              onClick={() => {
                playUiTickSound(soundEnabled);
                toggleReduceEffects();
              }}
              aria-pressed={reduceEffects}
              title={
                reduceEffects
                  ? "Effects reduced — click to restore full cinematic effects"
                  : "Reduce heavy effects, particles and parallax"
              }
              className={cn(
                "hidden items-center gap-1.5 rounded border px-2.5 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider transition-colors md:inline-flex cursor-pointer",
                reduceEffects
                  ? "border-accent-secondary bg-accent-secondary/15 text-accent-secondary"
                  : "border-border bg-surface text-titanium hover:border-border-strong hover:text-soft-white"
              )}
            >
              {reduceEffects ? (
                <EyeOff className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Sparkles className="h-3 w-3 text-accent" aria-hidden="true" />
              )}
              <span className="hidden xl:inline">
                {reduceEffects ? "FX: REDUCED" : "REDUCE FX"}
              </span>
            </button>

            {/* SOUND Toggle (muted by default) */}
            <button
              type="button"
              onClick={toggleSound}
              aria-label={soundEnabled ? "Mute workshop soundscape" : "Enable workshop soundscape"}
              aria-pressed={soundEnabled}
              title={soundEnabled ? "Sound enabled" : "Sound muted (click to enable)"}
              className={cn(
                "inline-flex h-9 w-9 items-center justify-center rounded border transition-colors cursor-pointer",
                soundEnabled
                  ? "border-accent-secondary bg-accent-secondary/15 text-accent-secondary"
                  : "border-border bg-surface text-titanium hover:border-border-strong hover:text-soft-white"
              )}
            >
              {soundEnabled ? (
                <Volume2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <VolumeX className="h-4 w-4" aria-hidden="true" />
              )}
            </button>

            <Link
              href="/contact"
              onClick={() => playUiTickSound(soundEnabled)}
              className="hidden font-mono text-[11px] tracking-wider text-titanium transition-colors hover:text-accent-secondary md:inline-block"
            >
              CONTACT
            </Link>

            <Magnetic className="hidden sm:block">
              <Link
                href="/join"
                onMouseEnter={() => setCursorMode("link")}
                onMouseLeave={() => setCursorMode("default")}
                onClick={() => playUiTickSound(soundEnabled)}
                className="anamorphic-btn inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-wider text-obsidian transition-colors hover:bg-accent-hover"
              >
                <span>JOIN US</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Magnetic>

            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-border bg-surface text-soft-white transition-colors hover:border-accent lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Industrial Full-Screen Mobile Drawer */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="atelier-grid fixed inset-0 z-50 flex flex-col justify-between overflow-y-auto bg-obsidian p-6 lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <div className="flex items-center gap-2.5">
              <span className="h-2 w-2 rounded-full bg-accent-secondary" />
              <span className="font-mono text-xs tracking-wider text-accent-secondary">
                ATELIER INDEX // THE MAKERS&apos; STUDIO
              </span>
            </div>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-border bg-surface text-soft-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Mobile links" className="my-5 grid grid-cols-1 gap-1.5">
            {[...PRIMARY_NAV, ...EXTRA_MOBILE_NAV].map((item, idx) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setDrawerOpen(false)}
                  className={cn(
                    "flex items-center justify-between rounded border px-4 py-2.5 font-display text-xl font-bold tracking-tight transition-colors",
                    active
                      ? "border-accent bg-surface text-accent"
                      : "border-transparent text-soft-white hover:border-border hover:bg-surface"
                  )}
                >
                  <span>
                    <span className="mr-3 font-mono text-xs text-text-muted">
                      {String(idx + 1).padStart(2, "0")}
                      {" // "}
                    </span>
                    {item.label}
                  </span>
                  <ArrowUpRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
                </Link>
              );
            })}
          </nav>

          <div className="flex flex-col gap-3 border-t border-border pt-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={toggleReduceEffects}
                className="flex-1 rounded border border-border bg-surface py-2 font-mono text-[11px] uppercase text-titanium"
              >
                {reduceEffects ? "FX: REDUCED" : "REDUCE FX"}
              </button>
              <button
                type="button"
                onClick={toggleSound}
                className="flex-1 rounded border border-border bg-surface py-2 font-mono text-[11px] uppercase text-titanium"
              >
                {soundEnabled ? "SOUND: ON" : "SOUND: MUTED"}
              </button>
            </div>

            <Link
              href="/join"
              onClick={() => setDrawerOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-accent py-3 font-mono text-xs font-bold uppercase tracking-wider text-obsidian"
            >
              <span>BECOME A MEMBER</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            <p className="font-mono text-[11px] text-text-muted">
              BUILD CLUB // STUDENT ENGINEERING ATELIER
            </p>
          </div>
        </div>
      )}
    </>
  );
}
