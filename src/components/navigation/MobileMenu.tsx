"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { MemberSessionUser } from "@/lib/auth/member-jwt";
import type { NavItem } from "@/lib/data/launch-mode";
import { cn } from "@/lib/utilities/cn";

/** Three lines that turn into a cross. */
export function MenuIcon({ open }: { open: boolean }) {
  return (
    <span aria-hidden="true" data-open={open} className="menu-icon">
      <span />
      <span />
      <span />
    </span>
  );
}

/**
 * Phone and tablet navigation: the whole screen below the bar. It stays open after a tap until the
 * next page takes over, so the old page never flashes back in between.
 */
export function MobileMenu({
  open,
  nav,
  isActive,
  user,
  loginHref,
  loggingOut,
  onLogout,
  onClose,
}: {
  open: boolean;
  nav: NavItem[];
  isActive: (href: string) => boolean;
  user: MemberSessionUser | null;
  loginHref: string;
  loggingOut: boolean;
  onLogout: () => void;
  onClose: () => void;
}) {
  // Kept on screen a moment longer than `open`, for the closing animation
  const [present, setPresent] = useState(open);
  const [going, setGoing] = useState<string | null>(null);
  const sheet = useRef<HTMLElement>(null);
  if (open && !present) setPresent(true);

  useEffect(() => {
    if (open || !present) return;
    const frame = requestAnimationFrame(() => {
      // Nothing to wait for, such as when a turned tablet now shows the desktop bar
      if (!sheet.current?.getAnimations().length) setPresent(false);
    });
    return () => cancelAnimationFrame(frame);
  }, [open, present]);

  if (!present) return null;

  const follow = (href: string) => () => {
    if (isActive(href) && href === window.location.pathname) onClose();
    else setGoing(href);
  };
  const account = buttonClass("tertiary", "md", "w-full px-gutter-sm");

  return (
    <>
      <div
        data-testid="menu-backdrop"
        data-open={open}
        aria-hidden="true"
        onClick={onClose}
        className="menu-backdrop fixed inset-x-0 top-[73px] bottom-0 bg-primary/40"
      />
      <nav
        ref={sheet}
        id="mobile-nav"
        aria-label="Mobile navigation"
        data-open={open}
        inert={!open}
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget && !open) {
            setPresent(false);
            setGoing(null);
          }
        }}
        // Down to the bottom edge on phones and tablets; a panel where the full bar shows too
        className="menu-sheet absolute inset-x-0 top-full h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain bg-surface min-[1240px]:h-auto min-[1240px]:max-h-[calc(100dvh-72px)] min-[1240px]:border-b min-[1240px]:border-soft-border"
      >
        <div className="blueprint-grid page-container relative isolate flex min-h-full flex-col gap-gutter-lg pt-gutter-sm pb-[max(var(--spacing-gutter-lg),env(safe-area-inset-bottom))]">
          <ul className="flex flex-1 flex-col">
            {nav.map((item, index) => {
              const active = isActive(item.href);
              return (
                <li
                  key={item.href}
                  className="flex max-h-[84px] flex-1 border-b border-soft-border"
                  style={{ "--i": index } as React.CSSProperties}
                >
                  <Link
                    href={item.href}
                    onClick={follow(item.href)}
                    aria-current={active ? "page" : undefined}
                    data-going={going === item.href || undefined}
                    className="menu-row flex min-h-[56px] w-full items-center gap-gutter-sm font-headline text-headline-md text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
                  >
                    <span aria-hidden="true" className="menu-row-mark" />
                    <span className="overflow-clip">
                      <span className="menu-row-text block">{item.label}</span>
                    </span>
                    <Icon name="arrow_forward" size={22} className="menu-row-arrow ml-auto text-secondary" />
                  </Link>
                </li>
              );
            })}
          </ul>
          <div className="menu-account flex flex-col gap-gutter-sm">
            {user ? (
              <>
                <p className="truncate font-body text-body-sm text-on-surface-variant">
                  Signed in as <strong className="font-semibold text-on-surface">{user.name}</strong>
                </p>
                <div className={cn("grid gap-gutter-sm", user.role === "member" ? "grid-cols-2" : "grid-cols-3")}>
                  <Link href="/profile" onClick={follow("/profile")} className={account}>
                    Profile
                  </Link>
                  {user.role !== "member" && (
                    <Link href="/admin/dashboard" className={account}>
                      CMS
                    </Link>
                  )}
                  <button type="button" disabled={loggingOut} onClick={onLogout} className={account}>
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </div>
              </>
            ) : (
              <a href={loginHref} className={account}>
                Login
              </a>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
