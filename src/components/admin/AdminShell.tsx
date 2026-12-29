"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Blocks,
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
  UserCheck,
  UserPlus,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { BrandLogo } from "@/components/brand/BrandLogo";
import type { AdminSession } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/permissions";
import type { ResourceName } from "@/lib/data/admin-mutations";
import { cn } from "@/lib/utilities/cn";

const ADMIN_NAV: Array<{
  href: string;
  label: string;
  icon: LucideIcon;
  resource?: ResourceName;
}> = [
  { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/components", label: "Components & Sections", icon: Blocks, resource: "components" },
  { href: "/admin/events", label: "Events & Forms", icon: Calendar, resource: "events" },
  { href: "/admin/registrations", label: "Registrations", icon: ClipboardList, resource: "registrations" },
  { href: "/admin/projects", label: "Projects", icon: FolderGit2, resource: "projects" },
  { href: "/admin/team", label: "Team", icon: Users, resource: "team" },
  { href: "/admin/members", label: "Members & Resumes", icon: UserCheck, resource: "members" },
  { href: "/admin/gallery", label: "Gallery", icon: Images, resource: "gallery" },
  { href: "/admin/journal", label: "Journal", icon: BookOpen, resource: "journal" },
  { href: "/admin/announcements", label: "Announcements", icon: Bell, resource: "announcements" },
  { href: "/admin/applications", label: "Applications", icon: UserPlus, resource: "applications" },
  { href: "/admin/messages", label: "Messages", icon: Inbox, resource: "messages" },
  { href: "/admin/settings", label: "Settings", icon: Settings, resource: "adminRoles" },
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
  const nav = ADMIN_NAV.filter((item) => !item.resource || can(session.role, item.resource, "read"));

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen bg-obsidian text-soft-white">
      {/* Desktop Sidebar — sticky & independently scrollable for comfortable management */}
      <aside
        data-lenis-prevent
        className="hidden w-64 shrink-0 flex-col justify-between border-r border-border bg-surface-secondary p-4 lg:sticky lg:top-0 lg:flex lg:h-screen lg:overflow-y-auto"
      >
        <div className="flex flex-col gap-6">
          <Link href="/" className="flex items-center gap-2.5 px-2 pt-1">
            <div className="flex h-8 w-10 shrink-0 items-center justify-center rounded border border-border-strong bg-surface px-1">
              <BrandLogo variant="simple" decorative className="h-6 w-auto" />
            </div>
            <div className="flex flex-col">
              <span className="font-display text-sm font-bold text-soft-white">
                BUILD CLUB
              </span>
              <span className="font-mono text-[10px] text-accent-secondary">
                Site admin
              </span>
            </div>
          </Link>

          <nav aria-label="Admin navigation" className="flex flex-col gap-1">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-2.5 rounded px-3 py-2 font-mono text-xs font-semibold transition-colors",
                    active
                      ? "bg-accent text-on-accent"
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
            <Link
              href="/profile"
              className="hidden rounded border border-border bg-surface px-3 py-1.5 font-mono text-[11px] font-semibold text-text-secondary hover:border-accent hover:text-soft-white sm:inline-flex"
            >
              MY PROFILE
            </Link>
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
          <div
            data-lenis-prevent
            className="flex h-full w-72 flex-col justify-between overflow-y-auto border-r border-border bg-surface-secondary p-4"
          >
            <div className="flex flex-col gap-4 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <span className="font-display text-sm font-bold text-soft-white">
                  Site admin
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
                {nav.map((item) => {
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
                          ? "bg-accent text-on-accent"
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
