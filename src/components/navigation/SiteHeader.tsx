"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { ArrowUpRight, Menu, X } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Magnetic } from "@/components/ui/Magnetic";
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
  const { reduceEffects, setCursorMode } = useCinematic();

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
      <header
        className="sticky top-0 z-50 h-16 border-b border-border bg-[#0B0F0E]/92 lg:h-[72px]"
        style={{ backdropFilter: "blur(8px)" }}
      >
        <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-4 px-[clamp(16px,4vw,48px)]">
          {/* Logo */}
          <Link
            href="/"
            onMouseEnter={() => setCursorMode("link")}
            onMouseLeave={() => setCursorMode("default")}
            className="group flex shrink-0 items-center gap-3 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-secondary"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded border border-border-strong bg-surface transition-colors duration-150 group-hover:border-accent">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
            <span className="font-display text-base font-bold tracking-tight text-soft-white lg:text-lg">
              BUILD CLUB
            </span>
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
            {PRIMARY_NAV.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onMouseEnter={() => setCursorMode("link")}
                  onMouseLeave={() => setCursorMode("default")}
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

          {/* Right Actions: CONTACT | JOIN US */}
          <div className="flex shrink-0 items-center gap-4">
            <Link
              href="/contact"
              onMouseEnter={() => setCursorMode("link")}
              onMouseLeave={() => setCursorMode("default")}
              className={cn(
                "hidden font-mono text-[11px] font-medium tracking-wider transition-colors md:inline-block",
                isActive("/contact")
                  ? "text-accent-secondary"
                  : "text-titanium hover:text-soft-white"
              )}
            >
              CONTACT
            </Link>

            <Magnetic className="hidden sm:block">
              <Link
                href="/join"
                onMouseEnter={() => setCursorMode("link")}
                onMouseLeave={() => setCursorMode("default")}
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

      {/* Full-Screen Cinematic Mobile Drawer with Staggered Link Reveals */}
      {drawerOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mobile navigation"
          className="atelier-grid fixed inset-0 z-[60] flex flex-col justify-between overflow-y-auto bg-obsidian p-6 lg:hidden"
        >
          <div className="flex items-center justify-between border-b border-border pb-4">
            <span className="font-display text-lg font-bold text-soft-white">BUILD CLUB</span>
            <button
              type="button"
              onClick={() => setDrawerOpen(false)}
              aria-label="Close navigation menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded border border-border bg-surface text-soft-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          <nav aria-label="Mobile links" className="my-6 grid grid-cols-1 gap-1.5">
            {[...PRIMARY_NAV, ...EXTRA_MOBILE_NAV].map((item, idx) => {
              const active = isActive(item.href);
              return (
                <motion.div
                  key={item.href}
                  initial={reduceEffects ? false : { opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{
                    duration: 0.35,
                    delay: idx * 0.035,
                    ease: [0.16, 1, 0.3, 1],
                  }}
                >
                  <Link
                    href={item.href}
                    onClick={() => setDrawerOpen(false)}
                    className={cn(
                      "flex items-center justify-between rounded border px-4 py-3 font-display text-xl font-bold tracking-tight transition-colors",
                      active
                        ? "border-accent bg-surface text-accent"
                        : "border-transparent text-soft-white hover:border-border hover:bg-surface"
                    )}
                  >
                    <span>{item.label}</span>
                    <ArrowUpRight className="h-4 w-4 text-text-muted" aria-hidden="true" />
                  </Link>
                </motion.div>
              );
            })}
          </nav>

          <div className="border-t border-border pt-4">
            <Link
              href="/join"
              onClick={() => setDrawerOpen(false)}
              className="inline-flex w-full items-center justify-center gap-2 rounded bg-accent py-3.5 font-mono text-xs font-bold uppercase tracking-wider text-obsidian"
            >
              <span>JOIN US</span>
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
