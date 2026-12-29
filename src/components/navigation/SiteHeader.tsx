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
const quietLink =
  "rounded-sm font-label text-label-lg text-on-surface-variant transition-colors duration-state-change ease-state-change hover:text-primary";
const mobileLink = "flex min-h-[44px] items-center rounded px-gutter-sm font-label text-label-lg";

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
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMenuPath(null);
      menuButton.current?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-gutter-sm focus:top-gutter-sm focus:z-50 focus:rounded focus:bg-primary focus:px-gutter-md focus:py-gutter-sm focus:text-on-primary"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-soft-border bg-surface">
        <div className="mx-auto flex h-[72px] max-w-[1200px] items-center justify-between gap-gutter-lg px-gutter-md md:px-gutter-lg">
          <Link
            href="/"
            className={cn("flex shrink-0 items-center gap-gutter-sm rounded-sm", focusRing)}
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
              <span className="font-headline text-title-md leading-tight text-on-surface">
                BUILD CLUB
              </span>
              <span className="hidden font-mono text-mono-sm text-outline sm:block">
                VIT Bhimavaram
              </span>
            </span>
          </Link>

          <nav
            aria-label="Primary navigation"
            className={cn("hidden items-center gap-gutter-lg", longNav ? "min-[1240px]:flex" : "lg:flex")}
          >
            {nav.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "border-b-2 pb-1 font-label text-label-lg",
                    active
                      ? "border-workshop-amber text-primary"
                      : "border-transparent text-on-surface-variant transition-colors duration-state-change ease-state-change hover:text-primary"
                  )}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="relative flex items-center gap-gutter-sm">
            {/* Out of the flow so the centred navigation keeps its position */}
            <div
              className={cn(
                "absolute right-full mr-gutter-md hidden items-center gap-gutter-md whitespace-nowrap",
                !longNav && "lg:flex"
              )}
            >
              {user ? (
                <>
                  {user.role !== "member" && (
                    <Link href="/admin/dashboard" className={quietLink}>
                      CMS
                    </Link>
                  )}
                  <Link href="/profile" title={`${user.name} (${user.email})`} className={quietLink}>
                    Profile
                  </Link>
                  <button
                    type="button"
                    disabled={loggingOut}
                    onClick={() => void logout()}
                    className={quietLink}
                  >
                    Logout
                  </button>
                </>
              ) : (
                <a href={loginHref} className={quietLink}>
                  Login
                </a>
              )}
            </div>
            <Link
              href="/join"
              aria-current={isActive("/join") ? "page" : undefined}
              className={cn(
                "inline-flex min-h-[44px] items-center justify-center rounded bg-workshop-amber px-gutter-md font-label text-label-lg text-on-workshop-amber transition-opacity duration-state-change ease-state-change",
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
                "inline-flex h-[44px] w-[44px] items-center justify-center rounded border border-soft-border bg-surface text-on-surface transition-colors duration-state-change ease-state-change hover:bg-mist-mint",
                focusRing,
                !longNav && "lg:hidden"
              )}
            >
              <Icon name="menu" size={22} />
            </button>
          </div>
        </div>

        {menuOpen && (
          <nav
            id="mobile-nav"
            aria-label="Mobile navigation"
            className={cn(
              "menu-enter max-h-[calc(100dvh-72px)] overflow-y-auto border-t border-soft-border bg-surface px-gutter-md py-gutter-md",
              !longNav && "lg:hidden"
            )}
          >
            <div className="flex flex-col gap-gutter-xs">
              {nav.map((item) => {
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMenuPath(null)}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      mobileLink,
                      active
                        ? "bg-mist-mint text-on-mist-mint"
                        : "text-on-surface-variant hover:bg-surface-container-low"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
              <div className="mt-gutter-sm flex flex-col gap-gutter-xs border-t border-soft-border pt-gutter-sm">
                {user ? (
                  <>
                    <Link
                      href="/profile"
                      className={cn(mobileLink, "text-on-surface-variant hover:bg-surface-container-low")}
                    >
                      Profile
                    </Link>
                    {user.role !== "member" && (
                      <Link
                        href="/admin/dashboard"
                        className={cn(mobileLink, "text-on-surface-variant hover:bg-surface-container-low")}
                      >
                        CMS
                      </Link>
                    )}
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={() => void logout()}
                      className={cn(mobileLink, "text-on-surface-variant hover:bg-surface-container-low")}
                    >
                      {loggingOut ? "Logging out..." : "Logout"}
                    </button>
                  </>
                ) : (
                  <a
                    href={loginHref}
                    className={cn(mobileLink, "text-on-surface-variant hover:bg-surface-container-low")}
                  >
                    Login
                  </a>
                )}
              </div>
            </div>
          </nav>
        )}
      </header>

      {authError && (
        <div role="alert" className="border-b border-soft-border bg-error-container text-on-error-container">
          <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-gutter-md px-gutter-md py-gutter-sm font-body text-body-sm md:px-gutter-lg">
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
