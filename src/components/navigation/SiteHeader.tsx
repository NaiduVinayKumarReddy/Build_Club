"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, X } from "lucide-react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { MobileTelemetryHud } from "@/components/cinematic/MobileTelemetryHud";
import { Magnetic } from "@/components/ui/Magnetic";
import { cn } from "@/lib/utilities/cn";

const PRIMARY_NAV = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/activities", label: "What We Do" },
  { href: "/events", label: "Events" },
  { href: "/projects", label: "Projects" },
  { href: "/team", label: "Team" },
  { href: "/gallery", label: "Gallery" },
];

const EXTRA_MOBILE_NAV = [
  { href: "/contact", label: "Contact" },
  { href: "/announcements", label: "Announcements" },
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
                    "relative whitespace-nowrap px-2.5 py-2 font-mono text-xs font-medium tracking-wide transition-colors duration-150 xl:px-3",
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

          {/* Right Actions: Contact | Join Us */}
          <div className="flex shrink-0 items-center gap-4">
            <Link
              href="/contact"
              onMouseEnter={() => setCursorMode("link")}
              onMouseLeave={() => setCursorMode("default")}
              className={cn(
                "hidden font-mono text-xs font-medium tracking-wide transition-colors md:inline-block",
                isActive("/contact")
                  ? "text-accent-secondary"
                  : "text-titanium hover:text-soft-white"
              )}
            >
              Contact
            </Link>

            <Magnetic className="hidden sm:block">
              <Link
                href="/join"
                onMouseEnter={() => setCursorMode("link")}
                onMouseLeave={() => setCursorMode("default")}
                className="anamorphic-btn inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-obsidian transition-colors hover:bg-accent-hover"
              >
                <span>Join Us</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </Magnetic>

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setDrawerOpen((v) => !v)}
              aria-label={drawerOpen ? "Close menu" : "Open menu"}
              aria-expanded={drawerOpen}
              className="relative inline-flex h-11 w-11 items-center justify-center rounded border border-border bg-surface text-soft-white transition-colors hover:border-accent lg:hidden"
            >
              <span className="sr-only">Menu</span>
              <span className="relative flex h-4 w-5 flex-col justify-between" aria-hidden="true">
                <span
                  className={cn(
                    "block h-[1.8px] w-full rounded-full bg-soft-white transition-transform duration-300",
                    drawerOpen && "translate-y-[7px] rotate-45 bg-[#E8672A]"
                  )}
                />
                <span
                  className={cn(
                    "block h-[1.8px] w-3.5 self-end rounded-full bg-[#B6F23A] transition-all duration-200",
                    drawerOpen && "w-0 opacity-0"
                  )}
                />
                <span
                  className={cn(
                    "block h-[1.8px] w-full rounded-full bg-soft-white transition-transform duration-300",
                    drawerOpen && "-translate-y-[7px] -rotate-45 bg-[#E8672A]"
                  )}
                />
              </span>
            </button>
          </div>
        </div>
      </header>

      <MobileTelemetryHud />

      {/* Full-Screen Mobile Menu */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            initial={reduceEffects ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceEffects ? undefined : { opacity: 0 }}
            transition={{ duration: 0.24 }}
            className="fixed inset-0 z-[60] flex flex-col justify-between overflow-y-auto bg-[#07090B]/95 p-5 pb-[calc(22px+env(safe-area-inset-bottom,0px))] backdrop-blur-xl lg:hidden"
          >
            {/* Subtle Workshop Backdrop */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
              <Image
                src="/images/workshop/backdrop-iot-desk-640.webp"
                alt=""
                fill
                sizes="100vw"
                className="object-cover opacity-25 blur-sm"
              />
              <div
                className="absolute inset-0 opacity-35"
                style={{
                  backgroundImage: "url('/images/workshop/pcb-trace-seamless.webp')",
                  backgroundSize: "360px 360px",
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#07090B]/80 via-[#07090B]/70 to-[#07090B]/95" />
            </div>

            {/* Clean Top Header */}
            <div className="flex items-center justify-between border-b border-[rgba(243,241,234,0.12)] pb-3.5">
              <div>
                <span className="block font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[#B6F23A]">
                  Menu
                </span>
                <span className="font-display text-lg font-bold text-soft-white">
                  BUILD CLUB
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[rgba(243,241,234,0.18)] bg-surface/90 text-soft-white hover:border-accent"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Simple Page Links */}
            <nav aria-label="Mobile links" className="my-4 grid grid-cols-1 gap-2">
              {[...PRIMARY_NAV, ...EXTRA_MOBILE_NAV].map((item, idx) => {
                const active = isActive(item.href);
                return (
                  <motion.div
                    key={item.href}
                    initial={reduceEffects ? false : { opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: idx * 0.03,
                      ease: [0.16, 1, 0.3, 1],
                    }}
                  >
                    <Link
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={cn(
                        "flex min-h-[48px] items-center justify-between rounded-lg border px-4 py-2.5 transition-colors",
                        active
                          ? "border-[#E8672A]/80 bg-[#E8672A]/12 text-[#FF8A4C]"
                          : "border-[rgba(243,241,234,0.08)] bg-[#12161A]/75 text-soft-white hover:border-border-strong"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <span
                          aria-hidden="true"
                          className={cn(
                            "h-2 w-2 rounded-full",
                            active ? "bg-[#B6F23A] shadow-[0_0_8px_#B6F23A]" : "bg-[#3E4C49]"
                          )}
                        />
                        <span className="font-display text-lg font-bold tracking-tight">
                          {item.label}
                        </span>
                      </div>
                      <ArrowUpRight className="h-4 w-4 text-titanium" aria-hidden="true" />
                    </Link>
                  </motion.div>
                );
              })}
            </nav>

            <div className="border-t border-[rgba(243,241,234,0.12)] pt-4">
              <Link
                href="/join"
                onClick={() => setDrawerOpen(false)}
                className="anamorphic-btn inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-lg bg-accent py-3.5 font-sans text-base font-bold text-obsidian shadow-[0_10px_28px_-8px_rgba(232,103,42,0.55)]"
              >
                <span>Join Build Club</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
