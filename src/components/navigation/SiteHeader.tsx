"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import gsap from "gsap";
import { AlertCircle, ArrowUpRight, LogOut, User, X } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { BrandLogo } from "@/components/brand/BrandLogo";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { useTheme } from "@/components/theme/ThemeProvider";
import { Magnetic } from "@/components/ui/Magnetic";
import {
  getVisiblePrimaryNav,
  getVisibleUtilityNav,
} from "@/lib/data/launch-mode";
import { cn } from "@/lib/utilities/cn";

export function SiteHeader() {
  const pathname = usePathname();
  const [drawerState, setDrawerState] = useState<{ open: boolean; path: string }>({
    open: false,
    path: pathname,
  });
  const drawerOpen = drawerState.open && drawerState.path === pathname;
  const setDrawerOpen = useCallback(
    (next: boolean | ((prev: boolean) => boolean)) => {
      setDrawerState((prev) => {
        const current = prev.open && prev.path === pathname;
        const resolved = typeof next === "function" ? next(current) : next;
        return { open: resolved, path: pathname };
      });
    },
    [pathname]
  );
  const {
    reduceEffects,
    setCursorMode,
    preloaderActive,
    dockedTick,
    setScrollLocked,
  } = useCinematic();
  const { user, loggingOut, authError, clearAuthError, logout } = useAuth();
  const googleLoginHref =
    pathname && pathname !== "/"
      ? `/api/auth/google?next=${encodeURIComponent(pathname)}`
      : "/api/auth/google";
  const { resolvedTheme } = useTheme();
  const visiblePrimaryNav = getVisiblePrimaryNav();
  const visibleUtilityNav = getVisibleUtilityNav();
  const allDrawerNav = [...visiblePrimaryNav, ...visibleUtilityNav];

  const headerRef = useRef<HTMLElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const logoDockRef = useRef<HTMLDivElement>(null);
  const logoSvgRef = useRef<SVGSVGElement>(null);
  const logoSparkRef = useRef<HTMLSpanElement>(null);
  const ctaSparkRef = useRef<HTMLSpanElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);
  const hoverTlRef = useRef<gsap.core.Timeline | null>(null);
  const wasDrawerOpenRef = useRef(false);

  const isActive = useCallback(
    (href: string) => {
      if (href === "/") return pathname === "/";
      return pathname === href || pathname.startsWith(`${href}/`);
    },
    [pathname]
  );

  // Dock pulse when Ignition Sequence lands on navbar logo
  useEffect(() => {
    if (dockedTick === 0 || reduceEffects) return;
    const dock = logoDockRef.current;
    const svg = logoSvgRef.current;
    if (!dock || !svg) return;

    const glow = svg.querySelector<SVGGElement>('[data-layer="glow"]');
    const tl = gsap.timeline();
    tl.fromTo(
      dock,
      { scale: 1.08 },
      { scale: 1, duration: 0.36, ease: "back.out(2)" }
    );
    if (glow) {
      tl.fromTo(
        glow,
        { opacity: 1.4 },
        { opacity: 1, duration: 0.45, ease: "power2.out" },
        0
      );
    }
    if (logoSparkRef.current) {
      tl.fromTo(
        logoSparkRef.current,
        { scale: 0.3, opacity: 0.95 },
        { scale: 2.1, opacity: 0, duration: 0.42, ease: "power2.out" },
        0
      );
    }
    return () => {
      tl.kill();
    };
  }, [dockedTick, reduceEffects]);

  // Zero-re-render scroll behavior: transparent scrim -> solid dark + shrink + hide/reveal + 2px progress
  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    let rafId = 0;
    let lastScrollY = Math.max(0, window.scrollY);
    let isHidden = false;
    let isScrolled = lastScrollY > 12;

    const applyHeaderVisuals = () => {
      rafId = 0;
      const y = Math.max(0, window.scrollY);
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / maxScroll));

      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${progress.toFixed(4)})`;
      }

      const nextScrolled = y > 12;
      if (nextScrolled !== isScrolled) {
        isScrolled = nextScrolled;
      }

      if (isScrolled) {
        header.dataset.scrolled = "true";
      } else {
        delete header.dataset.scrolled;
      }

      const focusInside = header.querySelector(":focus-visible") !== null;
      const delta = y - lastScrollY;

      if (drawerOpen || y <= 24 || focusInside) {
        if (isHidden) {
          isHidden = false;
          header.style.transform = "translate3d(0, 0, 0)";
        }
      } else if (y > 96 && delta > 6 && !isHidden) {
        isHidden = true;
        header.style.transform = "translate3d(0, -100%, 0)";
      } else if (delta < -2 && isHidden) {
        isHidden = false;
        header.style.transform = "translate3d(0, 0, 0)";
      }

      lastScrollY = y;
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(applyHeaderVisuals);
    };

    const onFocusIn = () => {
      if (isHidden) {
        isHidden = false;
        header.style.transform = "translate3d(0, 0, 0)";
      }
    };

    applyHeaderVisuals();
    header.style.transform = "translate3d(0, 0, 0)";
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    header.addEventListener("focusin", onFocusIn);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      header.removeEventListener("focusin", onFocusIn);
    };
  }, [drawerOpen, pathname]);

  // Mobile drawer: Esc, focus trap, scroll + Lenis lock, focus restoration
  useEffect(() => {
    if (!drawerOpen) {
      if (wasDrawerOpenRef.current) {
        wasDrawerOpenRef.current = false;
        if (!preloaderActive) {
          setScrollLocked(false);
          document.documentElement.style.overflow = "";
          document.body.style.overflow = "";
        }
        menuButtonRef.current?.focus();
      }
      return;
    }

    wasDrawerOpenRef.current = true;
    setScrollLocked(true);
    document.documentElement.style.overflow = "hidden";
    document.body.style.overflow = "hidden";

    const focusTimer = window.setTimeout(() => {
      const firstFocusable = drawerRef.current?.querySelector<HTMLElement>(
        'button, a[href], [tabindex]:not([tabindex="-1"])'
      );
      firstFocusable?.focus();
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setDrawerOpen(false);
        return;
      }

      if (e.key === "Tab" && drawerRef.current) {
        const focusables = Array.from(
          drawerRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
          )
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown);
      if (!preloaderActive) {
        setScrollLocked(false);
        document.documentElement.style.overflow = "";
        document.body.style.overflow = "";
      }
    };
  }, [drawerOpen, preloaderActive, setDrawerOpen, setScrollLocked]);

  // Logo hover animation: sequential circuit nodes, 60deg gear rotation, orbit sweep, copper glow bloom
  const handleLogoHover = () => {
    setCursorMode("link");
    if (reduceEffects || !logoSvgRef.current) return;

    hoverTlRef.current?.kill();
    const svg = logoSvgRef.current;
    const nodes = svg.querySelectorAll<SVGCircleElement>('[data-layer="circuit-node"]');
    const gearRotor = svg.querySelector<SVGGElement>('[data-layer="gear-rotor"]');
    const orbitSweep = svg.querySelector<SVGPathElement>('[data-layer="orbit-sweep"]');
    const glow = svg.querySelector<SVGGElement>('[data-layer="glow"]');

    const tl = gsap.timeline();
    hoverTlRef.current = tl;

    if (nodes.length > 0) {
      tl.to(
        nodes,
        {
          scale: 1.32,
          transformOrigin: "center center",
          duration: 0.16,
          stagger: 0.055,
          ease: "power2.out",
        },
        0
      ).to(
        nodes,
        {
          scale: 1,
          duration: 0.22,
          stagger: 0.055,
          ease: "power2.inOut",
        },
        0.16
      );
    }

    if (gearRotor) {
      tl.to(
        gearRotor,
        {
          rotation: "+=60",
          svgOrigin: "652 550",
          duration: 0.52,
          ease: "power3.inOut",
        },
        0
      );
    }

    if (orbitSweep) {
      tl.fromTo(
        orbitSweep,
        { strokeDasharray: 100, strokeDashoffset: 100, opacity: 0.92 },
        {
          strokeDashoffset: 0,
          opacity: 0,
          duration: 0.56,
          ease: "power2.inOut",
        },
        0.04
      );
    }

    if (glow) {
      tl.to(
        glow,
        { opacity: 1.45, duration: 0.25, ease: "power2.out" },
        0
      ).to(glow, { opacity: 1, duration: 0.35, ease: "power2.out" }, 0.25);
    }
  };

  const handleLogoClick = () => {
    if (reduceEffects || !logoSparkRef.current) return;
    gsap.fromTo(
      logoSparkRef.current,
      { scale: 0.25, opacity: 1 },
      { scale: 2.2, opacity: 0, duration: 0.38, ease: "power2.out" }
    );
  };

  const handleJoinHover = () => {
    setCursorMode("link");
    if (reduceEffects || !ctaSparkRef.current) return;
    gsap.fromTo(
      ctaSparkRef.current,
      { scale: 0.35, opacity: 0.95 },
      { scale: 1.9, opacity: 0, duration: 0.42, ease: "power2.out" }
    );
  };

  return (
    <>
      <a
        href="#main-content"
        onClick={(e) => {
          const main = document.querySelector("main");
          if (main) {
            e.preventDefault();
            if (!main.hasAttribute("tabindex")) main.setAttribute("tabindex", "-1");
            main.focus({ preventScroll: false });
            main.scrollIntoView({ behavior: reduceEffects ? "auto" : "smooth" });
          }
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[120] focus:rounded focus:bg-[#C6F24E] focus:px-3.5 focus:py-2 focus:font-mono focus:text-xs focus:font-bold focus:text-[#121513]"
      >
        Skip to content
      </a>

      {/* Reserved height prevents any layout shift when header shrinks 72px -> 60px */}
      <div className="relative z-50 h-16 shrink-0 lg:h-[72px]">
        <header
          ref={headerRef}
          className={cn(
            "fixed top-0 right-0 left-0 z-50 h-16 border-b border-transparent transition-[height,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] lg:h-[72px]",
            "bg-[linear-gradient(180deg,rgba(244,241,234,0.92)_0%,rgba(244,241,234,0.58)_72%,rgba(244,241,234,0)_100%)]",
            "dark:bg-[linear-gradient(180deg,rgba(11,15,14,0.88)_0%,rgba(11,15,14,0.46)_72%,rgba(11,15,14,0)_100%)]",
            "data-[scrolled=true]:h-14 data-[scrolled=true]:border-[#DDD7CA] data-[scrolled=true]:bg-none data-[scrolled=true]:bg-[#F4F1EA] data-[scrolled=true]:shadow-[0_12px_30px_-14px_rgba(80,40,10,0.14)] lg:data-[scrolled=true]:h-[60px]",
            "dark:data-[scrolled=true]:border-[rgba(224,101,47,0.28)] dark:data-[scrolled=true]:bg-none dark:data-[scrolled=true]:bg-[#0B0F0E] dark:data-[scrolled=true]:shadow-none"
          )}
          style={{ willChange: "transform" }}
        >
          <div className="mx-auto flex h-full max-w-[1360px] items-center justify-between gap-3 px-[clamp(16px,4vw,48px)]">
            {/* Animated Logo Mark + Condensed Wordmark */}
            <Link
              href="/"
              onMouseEnter={handleLogoHover}
              onMouseLeave={() => setCursorMode("default")}
              onClick={handleLogoClick}
              className="group relative flex shrink-0 items-center gap-2.5 rounded py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
            >
              <div
                ref={logoDockRef}
                data-navbar-logo-dock
                className="relative flex h-9 w-[48px] shrink-0 items-center justify-center"
              >
                <BrandLogo
                  variant="simple"
                  animated
                  decorative
                  idPrefix="nav"
                  svgRef={logoSvgRef}
                  className="h-9 w-auto"
                />
                <span
                  ref={logoSparkRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-full opacity-0"
                  style={{
                    background:
                      "radial-gradient(circle, rgba(255,138,76,0.75) 0%, rgba(198,242,78,0.25) 45%, transparent 72%)",
                  }}
                />
              </div>
              <span className="font-display text-base font-bold uppercase tracking-[-0.02em] text-text-primary group-hover:text-accent-text dark:group-hover:text-[#FF8A4C] lg:text-[18px]">
                BUILD CLUB
              </span>
            </Link>

            {/* Desktop Primary Navigation (centered links) */}
            <nav aria-label="Primary navigation" className="hidden items-center gap-0.5 lg:flex xl:gap-1.5">
              {visiblePrimaryNav.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onMouseEnter={() => setCursorMode("link")}
                    onMouseLeave={() => setCursorMode("default")}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "group relative whitespace-nowrap px-2.5 py-2 font-mono text-[11px] font-semibold uppercase leading-none tracking-[0.12em] xl:px-3",
                      "focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary",
                      active
                        ? "text-text-primary"
                        : "text-text-secondary hover:text-accent-text dark:hover:text-[#FF8A4C]"
                    )}
                  >
                    <span>{item.label}</span>
                    <span
                      aria-hidden="true"
                      className={cn(
                        "pointer-events-none absolute right-2.5 bottom-0 left-2.5 h-[2px] origin-left transition-transform duration-200 xl:right-3 xl:left-3",
                        active
                          ? "scale-x-100 bg-accent-secondary dark:bg-[#C6F24E]"
                          : "scale-x-0 bg-accent-text/70 group-hover:scale-x-100 dark:bg-[#FF8A4C]"
                      )}
                    />
                  </Link>
                );
              })}
            </nav>

            {/* Right Actions: Theme Toggle | Contact | Magnetic Join Us CTA + Mobile Menu Trigger */}
            <div className="flex shrink-0 items-center gap-2.5 lg:gap-3">
              <ThemeToggle />

              <Link
                href="/contact"
                onMouseEnter={() => setCursorMode("link")}
                onMouseLeave={() => setCursorMode("default")}
                aria-current={isActive("/contact") ? "page" : undefined}
                className={cn(
                  "group relative hidden whitespace-nowrap px-2.5 py-2 font-mono text-[11px] font-semibold uppercase leading-none tracking-[0.12em] lg:inline-block",
                  "focus-visible:rounded focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary",
                  isActive("/contact")
                    ? "text-accent-secondary dark:text-[#C6F24E]"
                    : "text-text-secondary hover:text-accent-text dark:hover:text-[#FF8A4C]"
                )}
              >
                <span>Contact</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    "pointer-events-none absolute right-2.5 bottom-0 left-2.5 h-[2px] origin-left transition-transform duration-200",
                    isActive("/contact")
                      ? "scale-x-100 bg-accent-secondary dark:bg-[#C6F24E]"
                      : "scale-x-0 bg-accent-text/70 group-hover:scale-x-100 dark:bg-[#FF8A4C]"
                  )}
                />
              </Link>

              {user ? (
                <div className="hidden items-center gap-2 lg:flex">
                  <Link
                    href="/profile"
                    title={`${user.name} (${user.email}) — Open Profile`}
                    className="inline-flex max-w-[180px] items-center gap-2 rounded border border-border-strong bg-surface px-2.5 py-1.5 font-sans text-xs font-semibold text-text-primary transition-colors hover:border-accent"
                  >
                    {user.picture ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={user.picture}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-5 w-5 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <User className="h-3.5 w-3.5 shrink-0 text-accent-text" aria-hidden="true" />
                    )}
                    <span className="truncate">{user.name}</span>
                  </Link>
                  {user.role !== "member" && (
                    <Link
                      href="/admin/dashboard"
                      className="inline-flex items-center rounded border border-accent-secondary/50 bg-surface-secondary px-2.5 py-2 font-mono text-[10px] font-bold uppercase tracking-[0.1em] text-accent-secondary transition-colors hover:border-accent hover:text-accent-text"
                    >
                      CMS
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => void logout()}
                    disabled={loggingOut}
                    className="inline-flex items-center gap-1.5 rounded border border-border-strong bg-surface-secondary px-3 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-text-primary transition-colors hover:border-accent hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary disabled:opacity-60"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{loggingOut ? "..." : "Logout"}</span>
                  </button>
                </div>
              ) : (
                <Magnetic strength={0.25} className="hidden lg:block">
                  <a
                    href={googleLoginHref}
                    onMouseEnter={handleJoinHover}
                    onMouseLeave={() => setCursorMode("default")}
                    className="anamorphic-btn relative inline-flex items-center gap-1.5 rounded bg-accent px-4 py-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-on-accent shadow-[0_8px_22px_-6px_rgba(224,101,47,0.42)] transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary dark:shadow-[0_8px_22px_-6px_rgba(224,101,47,0.6)]"
                  >
                    <span
                      ref={ctaSparkRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1 rounded-md opacity-0"
                      style={{
                        background:
                          "radial-gradient(circle, rgba(255,216,190,0.65) 0%, rgba(255,138,76,0.2) 55%, transparent 75%)",
                      }}
                    />
                    <span className="relative z-10">Login</span>
                    <ArrowUpRight className="relative z-10 h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                </Magnetic>
              )}

              {/* Mobile Menu Trigger (< 1024px) */}
              <button
                ref={menuButtonRef}
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                aria-label={drawerOpen ? "Close menu" : "Open menu"}
                aria-expanded={drawerOpen}
                aria-controls="mobile-nav-drawer"
                className="relative inline-flex h-11 w-11 items-center justify-center rounded border border-border bg-surface text-text-primary transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary lg:hidden"
              >
                <span className="sr-only">{drawerOpen ? "Close menu" : "Open menu"}</span>
                <span className="relative flex h-4 w-5 flex-col justify-between" aria-hidden="true">
                  <span
                    className={cn(
                      "block h-[2px] w-full origin-center rounded-full bg-text-primary transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      drawerOpen && "translate-y-[7px] rotate-45 bg-accent-text dark:bg-[#FF8A4C]"
                    )}
                  />
                  <span
                    className={cn(
                      "block h-[2px] w-3.5 self-end rounded-full bg-accent-secondary transition-all duration-200 dark:bg-[#C6F24E]",
                      drawerOpen && "w-0 opacity-0"
                    )}
                  />
                  <span
                    className={cn(
                      "block h-[2px] w-full origin-center rounded-full bg-text-primary transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                      drawerOpen && "-translate-y-[7px] -rotate-45 bg-accent-text dark:bg-[#FF8A4C]"
                    )}
                  />
                </span>
              </button>
            </div>
          </div>

          {/* 2px Copper Scroll Progress Line along Header Bottom Edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-0 bottom-0 left-0 h-[2px] bg-[rgba(18,21,19,0.08)] dark:bg-[rgba(244,241,234,0.06)]"
          >
            <div
              ref={progressBarRef}
              className="h-full w-full origin-left bg-gradient-to-r from-[#E0652F] via-[#FF8A4C] to-[#526C00] dark:to-[#C6F24E]"
              style={{ transform: "scaleX(0)" }}
            />
          </div>
        </header>

        {authError && (
          <div
            role="alert"
            className="fixed top-16 right-0 left-0 z-40 border-b border-status-error bg-surface-secondary px-4 py-2.5 text-sm font-medium text-status-error shadow-sm lg:top-[72px]"
          >
            <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
              <button
                type="button"
                onClick={clearAuthError}
                aria-label="Dismiss sign-in notice"
                className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded border border-border-strong bg-surface text-text-primary hover:border-accent"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Full-Screen Cinematic Mobile Menu (< 1024px) */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            ref={drawerRef}
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={reduceEffects ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceEffects ? undefined : { opacity: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setDrawerOpen(false);
            }}
            className="fixed inset-0 z-[80] flex flex-col justify-between overflow-y-auto bg-background pt-[max(14px,env(safe-area-inset-top,14px))] pr-[max(18px,env(safe-area-inset-right,18px))] pb-[calc(20px+env(safe-area-inset-bottom,0px))] pl-[max(18px,env(safe-area-inset-left,18px))] text-text-primary lg:hidden"
          >
            {/* Photoreal Workshop Backdrop + Grain (low opacity, no heavy blur surface) */}
            <div
              aria-hidden="true"
              onClick={() => setDrawerOpen(false)}
              className="pointer-events-auto absolute inset-0 -z-10 overflow-hidden"
            >
              <Image
                src={
                  resolvedTheme === "dark"
                    ? "/images/dark/workshop/backdrop-iot-desk-640.webp"
                    : "/images/light/workshop/backdrop-iot-desk-640.webp"
                }
                alt=""
                fill
                sizes="100vw"
                className="pointer-events-none object-cover opacity-22"
              />
              <div className="film-grain-layer pointer-events-none absolute inset-0 opacity-35 mix-blend-multiply dark:mix-blend-overlay" />
              <div
                className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(244,241,234,0.92)_0%,rgba(244,241,234,0.78)_50%,rgba(244,241,234,0.96)_100%)] dark:bg-[linear-gradient(180deg,rgba(11,15,14,0.88)_0%,rgba(11,15,14,0.72)_50%,rgba(11,15,14,0.96)_100%)]"
              />
            </div>

            {/* Top Bar inside Mobile Overlay */}
            <div className="flex shrink-0 items-center justify-between border-b border-border pb-3">
              <Link
                href="/"
                onClick={() => setDrawerOpen(false)}
                className="flex items-center gap-2.5 focus-visible:rounded focus-visible:outline-2 focus-visible:outline-accent-secondary"
              >
                <BrandLogo variant="simple" decorative className="h-8 w-auto" />
                <span className="font-display text-base font-bold uppercase tracking-[-0.02em] text-text-primary">
                  BUILD CLUB
                </span>
              </Link>
              <div className="flex items-center gap-2">
                <ThemeToggle />
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-11 w-11 items-center justify-center rounded border border-border bg-surface text-text-primary transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-accent-secondary"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Huge Stacked Links with Staggered Mask-Up Reveal */}
            <nav aria-label="Mobile navigation links" className="my-auto py-4">
              <ul className="flex flex-col gap-1 sm:gap-2">
                {allDrawerNav.map((item, idx) => {
                  const active = isActive(item.href);
                  const num = String(idx + 1).padStart(2, "0");
                  return (
                    <li key={item.href} className="overflow-hidden">
                      <motion.div
                        initial={reduceEffects ? false : { y: "105%", opacity: 0 }}
                        animate={{ y: "0%", opacity: 1 }}
                        exit={reduceEffects ? undefined : { y: "80%", opacity: 0 }}
                        transition={{
                          duration: 0.42,
                          delay: reduceEffects ? 0 : idx * 0.038,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                      >
                        <Link
                          href={item.href}
                          onClick={() => setDrawerOpen(false)}
                          aria-current={active ? "page" : undefined}
                          className={cn(
                            "group flex items-baseline justify-between gap-3 py-1 transition-colors focus-visible:rounded focus-visible:outline-2 focus-visible:outline-accent-secondary",
                            active
                              ? "text-accent-text dark:text-[#FF8A4C]"
                              : "text-text-primary hover:text-accent-text dark:hover:text-[#FF8A4C]"
                          )}
                        >
                          <span className="flex items-baseline gap-3">
                            <span
                              aria-hidden="true"
                              className={cn(
                                "font-mono text-xs tabular-nums",
                                active ? "text-accent-secondary dark:text-[#C6F24E]" : "text-text-muted"
                              )}
                            >
                              {num}
                            </span>
                            <span className="font-display text-[clamp(24px,6.8vw,52px)] leading-[1.06] font-bold uppercase tracking-[-0.03em] sm:text-[clamp(30px,7vw,56px)] [@media(max-height:540px)]:text-[clamp(22px,5.5vh,34px)]">
                              {item.label}
                            </span>
                          </span>
                          <span
                            aria-hidden="true"
                            className={cn(
                              "h-2.5 w-2.5 shrink-0 rounded-full transition-transform duration-200",
                              active
                                ? "bg-accent-secondary dark:bg-[#C6F24E] dark:shadow-[0_0_10px_#C6F24E]"
                                : "bg-border-strong group-hover:scale-125 group-hover:bg-accent"
                            )}
                          />
                        </Link>
                      </motion.div>
                    </li>
                  );
                })}
              </ul>
            </nav>

            {/* Bottom Pinned Auth Action (Login or Signed-in User + Logout) */}
            <div className="shrink-0 border-t border-border pt-4">
              {user ? (
                <div className="flex flex-col gap-3">
                  <Link
                    href="/profile"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-between gap-2.5 rounded border border-border-strong bg-surface px-3.5 py-2.5 transition-colors hover:border-accent"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      {user.picture ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={user.picture}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-7 w-7 shrink-0 rounded-full object-cover"
                        />
                      ) : (
                        <User className="h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-sans text-sm font-semibold text-text-primary">
                          {user.name}
                        </p>
                        <p className="truncate font-mono text-[11px] text-text-secondary">
                          {user.email}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] font-bold uppercase text-accent-text">
                      Profile →
                    </span>
                  </Link>
                  {user.role !== "member" && (
                    <Link
                      href="/admin/dashboard"
                      onClick={() => setDrawerOpen(false)}
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded border border-accent-secondary/50 bg-surface py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-accent-secondary"
                    >
                      Open Admin CMS
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await logout();
                      setDrawerOpen(false);
                    }}
                    disabled={loggingOut}
                    className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded border border-border-strong bg-surface-secondary py-3 font-mono text-sm font-bold uppercase tracking-[0.12em] text-text-primary transition-colors hover:border-accent hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary disabled:opacity-60"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>{loggingOut ? "Logging out..." : "Logout"}</span>
                  </button>
                </div>
              ) : (
                <a
                  href={googleLoginHref}
                  onClick={() => setDrawerOpen(false)}
                  className="anamorphic-btn inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded bg-accent py-3.5 font-mono text-sm font-bold uppercase tracking-[0.12em] text-on-accent shadow-[0_12px_28px_-8px_rgba(224,101,47,0.45)] transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary dark:shadow-[0_12px_28px_-8px_rgba(224,101,47,0.55)]"
                >
                  <span>Login</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
