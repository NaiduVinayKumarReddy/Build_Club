"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { useSiteChrome } from "@/components/site/SiteChromeProvider";
import { Icon } from "@/components/ui/Icon";
import { getVisiblePrimaryNav, getVisibleUtilityNav } from "@/lib/data/launch-mode";
import { cn } from "@/lib/utilities/cn";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";
// Text links are 44px tall so they are easy to hit, and share one baseline with the buttons
const barLink =
  "inline-flex min-h-[44px] items-center rounded-sm font-label text-label-lg text-on-surface-variant transition-colors duration-state-change ease-state-change hover:text-primary";
const navUnderline =
  "relative after:absolute after:inset-x-0 after:bottom-1.5 after:h-0.5 after:origin-left after:bg-workshop-amber after:transition-transform after:duration-surface-enter after:ease-surface-enter";
const menuLink =
  "flex min-h-[48px] w-full items-center rounded px-gutter-sm font-label text-label-lg text-on-surface-variant transition-colors duration-state-change hover:bg-surface-container-low active:bg-mist-mint";

export function SiteHeader() {
  const pathname = usePathname();
  const { user, loggingOut, authError, clearAuthError, logout } = useAuth();
  const { sections } = useSiteChrome();
  // Remembering the path closes the menu by itself after navigation
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const menuButton = useRef<HTMLButtonElement>(null);

  const nav = [...getVisiblePrimaryNav(sections), ...getVisibleUtilityNav()];
  // Optional sections make the row too long for laptops: keep the menu button there
  const longNav = nav.length > 7;
  const loginHref =
    pathname === "/" ? "/api/auth/google" : `/api/auth/google?next=${encodeURIComponent(pathname)}`;

  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);

  useEffect(() => {
    if (!menuOpen) return;
    const close = () => setMenuPath(null);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      close();
      menuButton.current?.focus();
    };
    // Turning a tablet can switch to the desktop bar, which has no menu to close
    const onResize = () => {
      if (menuButton.current?.offsetParent === null) close();
    };
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);
    return () => {
      root.style.overflow = previous;
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [menuOpen]);

  // Where the full bar fits: signed-in links need more room, optional sections more still
  const showBar = longNav
    ? "min-[1240px]:flex"
    : user
      ? "min-[1140px]:flex"
      : "lg:flex";
  const hideMenu = longNav ? "" : user ? "min-[1140px]:hidden" : "lg:hidden";

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-gutter-sm focus:top-gutter-sm focus:z-50 focus:rounded focus:bg-primary focus:px-gutter-md focus:py-gutter-sm focus:text-on-primary"
      >
        Skip to content
      </a>

      <header
        className="sticky top-0 z-30 border-b border-soft-border bg-surface"
        onBlur={(e) => {
          // Tabbing past the last link must not land on the page hidden behind the menu
          const next = e.relatedTarget;
          if (menuOpen && next && !e.currentTarget.contains(next)) setMenuPath(null);
        }}
      >
        <div className="page-container flex h-[72px] items-center justify-between gap-gutter-md lg:gap-gutter-lg">
          <Link
            href="/"
            className={cn("flex shrink-0 items-center gap-gutter-sm rounded-sm lg:flex-1", focusRing)}
          >
            <Image
              src="/brand/emblem.webp"
              alt="BUILD CLUB official emblem"
              width={40}
              height={40}
              priority
              className="h-10 w-10 shrink-0 rounded-sm border border-soft-border object-cover"
            />
            <span className="flex flex-col">
              <span className="whitespace-nowrap font-headline text-title-md leading-tight text-on-surface">
                BUILD CLUB
              </span>
              <span className="hidden whitespace-nowrap font-mono text-mono-sm text-outline sm:block">
                VIT Bhimavaram
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className={cn("hidden shrink-0 items-center gap-gutter-md xl:gap-gutter-lg", showBar)}
          >
            {nav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    barLink,
                    navUnderline,
                    focusRing,
                    active ? "text-primary" : "after:scale-x-0 hover:after:scale-x-100"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex shrink-0 items-center justify-end gap-gutter-md lg:flex-1">
            <div
              className={cn(
                "hidden items-center gap-gutter-md whitespace-nowrap",
                !longNav && showBar
              )}
            >
              {user ? (
                <>
                  {user.role !== "member" && (
                    <Link href="/admin/dashboard" className={cn(barLink, focusRing)}>
                      CMS
                    </Link>
                  )}
                  <Link
                    href="/profile"
                    aria-current={isActive("/profile") ? "page" : undefined}
                    title={`${user.name} (${user.email})`}
                    className={cn(
                      barLink,
                      navUnderline,
                      focusRing,
                      isActive("/profile") ? "text-primary" : "after:scale-x-0"
                    )}
                  >
                    Profile
                  </Link>
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => void logout()}
                    className={cn(barLink, focusRing)}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <a href={loginHref} className={cn(barLink, focusRing)}>
                  Login
                </a>
              )}
            </div>
            <div className="flex items-center gap-gutter-sm">
              <Link
                href="/join"
                aria-current={isActive("/join") ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded bg-workshop-amber px-gutter-sm font-label min-[360px]:px-gutter-md text-label-lg text-on-workshop-amber transition-[opacity,transform] duration-state-change ease-state-change active:translate-y-px",
                  isActive("/join") ? "ring-2 ring-primary" : "hover:opacity-90",
                  focusRing
                )}
              >
                Join Us
              </Link>
              <button
                ref={menuButton}
                type="button"
                aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
                aria-expanded={menuOpen}
                aria-controls="mobile-nav"
                onClick={() => setMenuPath(menuOpen ? null : pathname)}
                className={cn(
                  "inline-flex h-[44px] w-[44px] items-center justify-center rounded border border-soft-border text-on-surface transition-colors duration-state-change ease-state-change hover:bg-mist-mint",
                  menuOpen ? "bg-mist-mint" : "bg-surface",
                  focusRing,
                  hideMenu
                )}
              >
                <Icon name={menuOpen ? "close" : "menu"} size={22} />
              </button>
            </div>
          </div>
        </div>

        <span aria-hidden="true" className="scroll-progress" />

        {menuOpen && (
          <div className={hideMenu}>
            <div
              data-testid="menu-backdrop"
              aria-hidden="true"
              onClick={() => setMenuPath(null)}
              className="backdrop-enter fixed inset-x-0 top-[73px] bottom-0 bg-primary/40"
            />
            <nav
              id="mobile-nav"
              aria-label="Mobile navigation"
              // Down to the bottom edge on phones and tablets; a panel where the full bar shows too
              className="menu-enter absolute inset-x-0 top-full h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-b border-soft-border bg-surface min-[1240px]:h-auto min-[1240px]:max-h-[calc(100dvh-72px)]"
            >
              <div className="page-container flex min-h-full flex-col gap-gutter-xs pt-gutter-md pb-[max(var(--spacing-gutter-lg),env(safe-area-inset-bottom))]">
                {nav.map((item) => {
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMenuPath(null)}
                      aria-current={active ? "page" : undefined}
                      className={cn(menuLink, active && "bg-mist-mint text-on-mist-mint")}
                    >
                      {item.label}
                    </Link>
                  );
                })}
                <div className="mt-auto flex flex-col gap-gutter-xs border-t border-soft-border pt-gutter-sm">
                  {user ? (
                    <>
                      <Link href="/profile" onClick={() => setMenuPath(null)} className={menuLink}>
                        Profile
                      </Link>
                      {user.role !== "member" && (
                        <Link href="/admin/dashboard" className={menuLink}>
                          CMS
                        </Link>
                      )}
                      <button
                        type="button"
                        disabled={loggingOut}
                        onClick={() => void logout()}
                        className={menuLink}
                      >
                        {loggingOut ? "Logging out..." : "Logout"}
                      </button>
                    </>
                  ) : (
                    <a href={loginHref} className={menuLink}>
                      Login
                    </a>
                  )}
                </div>
              </div>
            </nav>
          </div>
        )}
      </header>

      {authError && (
        <div role="alert" className="border-b border-soft-border bg-error-container text-on-error-container">
          <div className="page-container flex items-center justify-between gap-gutter-md py-gutter-sm font-body text-body-sm">
            <span>{authError}</span>
            <button
              type="button"
              onClick={clearAuthError}
              aria-label="Dismiss sign-in notice"
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded"
            >
              <Icon name="close" size={20} />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
