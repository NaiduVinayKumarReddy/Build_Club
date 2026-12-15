"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  Calendar,
  ClipboardList,
  FolderGit2,
  Images,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { AdminSession } from "@/lib/auth/admin-session";
import { cn } from "@/lib/utilities/cn";

const ADMIN_NAV = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/events", label: "Events", icon: Calendar },
  { href: "/admin/registrations", label: "Registrations", icon: ClipboardList },
  { href: "/admin/projects", label: "Projects", icon: FolderGit2 },
  { href: "/admin/team", label: "Team", icon: Users },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/blog", label: "Blog", icon: BookOpen },
  { href: "/admin/announcements", label: "Announcements", icon: Bell },
  { href: "/admin/applications", label: "Applications", icon: UserPlus },
  { href: "/admin/messages", label: "Messages", icon: Inbox },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminShell({
  session,
  title,
  subtitle,
  children,
}: {
  session: AdminSession;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-obsidian text-soft-white">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-border bg-surface-secondary p-4 lg:flex">
        <div className="flex flex-col gap-6">
          <Link href="/" className="flex items-center gap-2.5 px-2 pt-1">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded border border-border-strong bg-surface">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 2L21 7V17L12 22L3 17V7L12 2Z" stroke="#E0652F" strokeWidth="1.8" />
                <circle cx="12" cy="12" r="2.2" fill="#C6F24E" />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold text-soft-white">
                BUILD CLUB
              </span>
              <span className="font-mono text-[10px] text-accent-secondary">
                ATELIER ADMIN
              </span>
            </div>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1">
            {ADMIN_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded px-3 py-2 font-mono text-xs font-semibold transition-colors",
                    active
                      ? "bg-accent text-obsidian"
                      : "text-titanium hover:bg-surface hover:text-soft-white"
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col gap-3 border-t border-border pt-4">
          <div className="rounded border border-border bg-surface p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-semibold text-soft-white">
                {session.fullName}
              </span>
              <Badge variant="secondary">{session.role}</Badge>
            </div>
            <p className="mt-1 truncate font-mono text-[10px] text-text-muted">
              {session.email}
            </p>
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex w-full items-center justify-center gap-2 rounded border border-border bg-surface px-3 py-2 font-mono text-xs font-semibold text-soft-white transition-colors hover:border-status-error hover:text-status-error cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        {session.isDemo && (
          <div className="border-b border-border bg-accent-secondary/15 px-4 py-2 text-center font-mono text-[11px] text-accent-secondary">
            DEVELOPMENT DEMO MODE — Local JSON store active. Configure Supabase env vars in{" "}
            <code>.env.local</code> for production auth &amp; PostgreSQL persistence.
          </div>
        )}

        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-border bg-obsidian/95 px-4 backdrop-blur-sm sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-9 w-9 items-center justify-center rounded border border-border bg-surface text-soft-white lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div>
              <h1 className="font-display text-lg font-bold text-soft-white sm:text-xl">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden text-xs text-titanium sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden items-center gap-1.5 rounded border border-border bg-surface px-2.5 py-1 font-mono text-[10px] text-accent-secondary sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-accent-secondary" />
              ATELIER CONSOLE
            </span>
            <Link
              href="/"
              className="rounded border border-border bg-surface px-3.5 py-1.5 font-mono text-[11px] font-semibold text-soft-white hover:border-accent"
            >
              PUBLIC SITE →
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* Mobile Sidebar Drawer */}
      {mobileOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Admin navigation"
          className="fixed inset-0 z-50 flex bg-obsidian/80 backdrop-blur-sm lg:hidden"
        >
          <div className="flex h-full w-72 flex-col justify-between border-r border-border bg-surface-secondary p-4">
            <div className="flex flex-col gap-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="font-display text-sm font-bold text-soft-white">
                  ATELIER ADMIN
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close admin menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-surface text-soft-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <nav className="flex flex-col gap-1">
                {ADMIN_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center gap-2.5 rounded px-3 py-2 font-mono text-xs font-semibold",
                        active
                          ? "bg-accent text-obsidian"
                          : "text-titanium hover:bg-surface hover:text-soft-white"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center justify-center gap-2 rounded border border-border bg-surface px-3 py-2 font-mono text-xs font-semibold text-soft-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
          <div className="flex-1" onClick={() => setMobileOpen(false)} />
        </div>
      )}
    </div>
  );
}
