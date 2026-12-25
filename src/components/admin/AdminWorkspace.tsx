"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  EyeOff,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import { AdminComponentsManager } from "@/components/admin/AdminComponentsManager";
import { AdminEventFieldsEditor } from "@/components/admin/AdminEventFieldsEditor";
import { AdminMembersManager } from "@/components/admin/AdminMembersManager";
import type { AdminSession } from "@/lib/auth/admin-session";
import type { DemoDatabase } from "@/lib/data/demo-store";
import type { ResourceName } from "@/lib/data/admin-mutations";
import type { EventCustomField, MemberProfileRecord } from "@/lib/types/domain";
import { cn, formatDateShort, slugify } from "@/lib/utilities/cn";

export type AdminSection =
  | "overview"
  | "components"
  | "events"
  | "registrations"
  | "projects"
  | "team"
  | "members"
  | "gallery"
  | "announcements"
  | "applications"
  | "messages"
  | "settings";

interface AdminWorkspaceProps {
  section: AdminSection;
  session: AdminSession;
  initialData: DemoDatabase;
}

const PAGE_SIZE = 8;

export function AdminWorkspace({
  section,
  session,
  initialData,
}: AdminWorkspaceProps) {
  const [data, setData] = useState<DemoDatabase>(initialData);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  // Confirmation modal state
  const [confirmDelete, setConfirmDelete] = useState<{
    resource: ResourceName;
    id: string;
    label: string;
  } | null>(null);

  // Create / Edit modal state
  const [editorState, setEditorState] = useState<{
    resource: ResourceName;
    mode: "create" | "edit";
    id?: string;
    draft: Record<string, unknown>;
  } | null>(null);

  // Detail viewer modal (registrations / applications / messages)
  const [detailModal, setDetailModal] = useState<{
    title: string;
    fields: Array<{ label: string; value: string }>;
    links?: Array<{ label: string; href: string }>;
  } | null>(null);

  function notify(type: "success" | "error", text: string) {
    setToast({ type, text });
    setTimeout(() => {
      setToast((prev) => (prev?.text === text ? null : prev));
    }, 4500);
  }

  async function refreshSnapshot() {
    const res = await fetch("/api/admin/resource");
    if (res.ok) {
      const json = await res.json();
      setData(json.snapshot);
    }
  }

  async function runMutation(params: {
    resource: ResourceName;
    action: "create" | "update" | "delete";
    id?: string;
    payload?: Record<string, unknown>;
    successMessage: string;
  }) {
    setBusy(true);
    try {
      const res = await fetch("/api/admin/resource", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resource: params.resource,
          action: params.action,
          id: params.id,
          payload: params.payload,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        notify("error", json.error || "Operation failed.");
        return false;
      }
      await refreshSnapshot();
      notify("success", params.successMessage);
      return true;
    } catch {
      notify("error", "Network error while saving changes.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function openCreateEditor(resource: ResourceName) {
    const defaults: Record<string, Record<string, unknown>> = {
      events: {
        title: "",
        slug: "",
        summary: "",
        description: "",
        category: "Workshop",
        status: "upcoming",
        registration_status: "open",
        event_date_label: "Upcoming Session",
        venue: "BUILD CLUB Workshop Lab",
        eligibility: "All VIT Students (1st–4th Year)",
        capacity: 60,
        registered_count: 0,
        cover_image: "/images/event-hackathon.webp",
        schedule: [],
        requirements: [],
        custom_fields: [],
        featured: false,
        is_published: true,
      },
      projects: {
        title: "",
        slug: "",
        tagline: "",
        description: "",
        category: "Robotics & Hardware",
        status: "Prototype",
        contributorsText: "[Placeholder: Student Contributors]",
        technologiesText: "ESP32, KiCad, TypeScript",
        cover_image: "/images/project-rover.jpg",
        gallery_images: ["/images/project-rover.jpg"],
        demo_url: "",
        repo_url: "",
        build_notes: "",
        featured: false,
        is_published: true,
      },
      team: {
        name: "",
        role: "",
        group_type: "executive",
        working_group: "Core Studio",
        branch: "CSE",
        year_label: "3rd Year",
        bio: "",
        display_order: data.team.length + 1,
        is_published: true,
      },
      gallery: {
        title: "",
        caption: "",
        category: "Studio Life",
        media_type: "image",
        media_url: "/images/campus-studio.jpg",
        thumbnail_url: "/images/campus-studio.jpg",
        captured_label: "[Placeholder: Studio Session]",
        aspect_ratio: "landscape",
        featured: false,
        is_published: true,
      },
      announcements: {
        title: "",
        slug: "",
        summary: "",
        body: "",
        category: "Notice",
        priority: "normal",
        published_label: "[Placeholder: Current Date]",
        is_published: true,
        published_at: new Date().toISOString(),
      },
      adminRoles: {
        email: "",
        full_name: "",
        role: "editor",
        is_active: true,
      },
    };
    if (resource === "announcements") {
      defaults.announcements.category = "Lab Notice";
    }
    setEditorState({
      resource,
      mode: "create",
      draft: defaults[resource] ?? {},
    });
  }

  function openEditEditor(resource: ResourceName, record: Record<string, unknown>) {
    const draft = { ...record };
    if (resource === "projects") {
      draft.contributorsText = Array.isArray(record.contributors)
        ? record.contributors.join(", ")
        : "";
      draft.technologiesText = Array.isArray(record.technologies)
        ? record.technologies.join(", ")
        : "";
    }
    setEditorState({
      resource,
      mode: "edit",
      id: String(record.id),
      draft,
    });
  }

  async function handleSaveEditor(e: React.FormEvent) {
    e.preventDefault();
    if (!editorState) return;
    const { resource, mode, id, draft } = editorState;
    const payload = { ...draft };

    if (
      (resource === "events" ||
        resource === "projects" ||
        resource === "announcements") &&
      typeof payload.title === "string" &&
      !payload.slug
    ) {
      payload.slug = slugify(payload.title);
    }

    if (resource === "projects") {
      payload.contributors = String(payload.contributorsText || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      payload.technologies = String(payload.technologiesText || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      delete payload.contributorsText;
      delete payload.technologiesText;
      payload.demo_url = payload.demo_url ? String(payload.demo_url) : null;
      payload.repo_url = payload.repo_url ? String(payload.repo_url) : null;
    }

    if (resource === "gallery") {
      payload.thumbnail_url = payload.media_url;
    }

    const ok = await runMutation({
      resource,
      action: mode === "create" ? "create" : "update",
      id,
      payload,
      successMessage: `${mode === "create" ? "Created" : "Updated"} ${resource} record.`,
    });
    if (ok) setEditorState(null);
  }

  // ---------- OVERVIEW ----------
  if (section === "overview") {
    const pendingRegs = data.registrations.filter(
      (r) => r.status === "pending" || r.status === "waitlisted"
    ).length;
    const pendingApps = data.applications.filter((a) => a.status === "pending").length;
    const stats = [
      { label: "Published Events", value: data.events.length, href: "/admin/events" },
      { label: "Pending Registrations", value: pendingRegs, href: "/admin/registrations" },
      { label: "Total Registrations", value: data.registrations.length, href: "/admin/registrations" },
      { label: "Pending Applications", value: pendingApps, href: "/admin/applications" },
      { label: "Member Profiles", value: data.members.length, href: "/admin/members" },
      { label: "Custom Components", value: data.components.length, href: "/admin/components" },
      { label: "Projects Archived", value: data.projects.length, href: "/admin/projects" },
      { label: "Unread Messages", value: data.messages.filter((m) => m.status === "unread").length, href: "/admin/messages" },
    ];

    return (
      <div className="flex flex-col gap-6">
        {toast && <ToastBanner toast={toast} />}

        {/* Quick Actions & Become a Member ON/STOP Switch */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-strong bg-surface p-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                QUICK CLUB CONTROLS
              </span>
              <Badge variant={data.settings.membership_open ? "success" : "warning"} mono>
                {data.settings.membership_open ? "Become a Member: ON" : "Become a Member: STOPPED"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-text-secondary">
              Create events, toggle Become a Member intake, edit website sections, or export registrations in one click.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant={data.settings.membership_open ? "danger" : "primary"}
              size="sm"
              disabled={busy}
              onClick={() =>
                void runMutation({
                  resource: "settings",
                  action: "update",
                  payload: { membership_open: !data.settings.membership_open },
                  successMessage: data.settings.membership_open
                    ? "Become a Member (/join) is now STOPPED."
                    : "Become a Member (/join) is now ON.",
                })
              }
            >
              {data.settings.membership_open ? "Stop Become a Member" : "Turn On Become a Member"}
            </Button>
            <Link
              href="/admin/events"
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent px-3.5 py-2 font-mono text-xs font-bold text-on-accent hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Create / Manage Events</span>
            </Link>
            <Link
              href="/admin/components"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-secondary px-3.5 py-2 font-mono text-xs font-semibold text-text-primary hover:border-accent"
            >
              <span>Components &amp; Sections</span>
            </Link>
            <a
              href="/api/admin/registrations/export"
              className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-secondary px-3.5 py-2 font-mono text-xs font-semibold text-text-primary hover:border-accent"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((st) => (
            <Link
              key={st.label}
              href={st.href}
              className="rounded-2xl border border-border bg-surface p-5 transition-colors hover:border-accent"
            >
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                {st.label}
              </span>
              <div className="mt-2 font-display text-3xl font-bold text-text-primary tabular-nums">
                {st.value}
              </div>
            </Link>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-display text-lg font-bold text-text-primary">
                Recent Event Registrations
              </h2>
              <Link
                href="/admin/registrations"
                className="text-xs font-semibold text-accent-secondary hover:text-accent"
              >
                Manage all →
              </Link>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {data.registrations.slice(0, 5).map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-secondary px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {r.full_name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-text-muted">
                      {r.roll_number || r.email} · {r.event_title || r.event_id}
                    </p>
                  </div>
                  <Badge variant={r.status === "confirmed" ? "success" : "warning"} mono>
                    {r.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="font-display text-lg font-bold text-text-primary">
                Recent Membership Applications
              </h2>
              <Link
                href="/admin/applications"
                className="text-xs font-semibold text-accent-secondary hover:text-accent"
              >
                Review all →
              </Link>
            </div>
            <div className="mt-4 flex flex-col gap-3">
              {data.applications.slice(0, 5).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border bg-surface-secondary px-4 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-text-primary">
                      {a.full_name}
                    </p>
                    <p className="truncate font-mono text-[11px] text-text-muted">
                      {a.roll_number || a.email} · {a.primary_track}
                    </p>
                  </div>
                  <Badge variant={a.status === "accepted" ? "success" : "secondary"} mono>
                    {a.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ---------- COMPONENTS & SECTION VISIBILITY ----------
  if (section === "components") {
    return (
      <div className="flex flex-col gap-6">
        {toast && <ToastBanner toast={toast} />}
        <AdminComponentsManager data={data} busy={busy} onMutate={runMutation} />
      </div>
    );
  }

  // ---------- MEMBERS & RESUMES ----------
  if (section === "members") {
    return (
      <div className="flex flex-col gap-6">
        {toast && <ToastBanner toast={toast} />}
        <AdminMembersManager members={data.members} busy={busy} onMutate={runMutation} />
      </div>
    );
  }

  // ---------- SETTINGS & PERMISSIONS ----------
  if (section === "settings") {
    return (
      <SettingsSection
        key={String(data.settings.membership_open)}
        session={session}
        data={data}
        busy={busy}
        toast={toast}
        onSaveSettings={(nextSettings) =>
          runMutation({
            resource: "settings",
            action: "update",
            payload: nextSettings,
            successMessage: "Studio settings updated.",
          })
        }
        onAddRole={() => openCreateEditor("adminRoles")}
        onDeleteRole={(id, label) =>
          setConfirmDelete({ resource: "adminRoles", id, label })
        }
        onToggleRole={(role) =>
          runMutation({
            resource: "adminRoles",
            action: "update",
            id: role.id,
            payload: { is_active: !role.is_active },
            successMessage: "Administrator status updated.",
          })
        }
        editorModal={
          editorState && (
            <EditorModal
              editorState={editorState}
              busy={busy}
              onClose={() => setEditorState(null)}
              onChange={(key, val) =>
                setEditorState((prev) =>
                  prev ? { ...prev, draft: { ...prev.draft, [key]: val } } : null
                )
              }
              onSubmit={handleSaveEditor}
            />
          )
        }
        confirmModal={
          confirmDelete && (
            <ConfirmDialog
              label={confirmDelete.label}
              busy={busy}
              onCancel={() => setConfirmDelete(null)}
              onConfirm={async () => {
                const ok = await runMutation({
                  resource: confirmDelete.resource,
                  action: "delete",
                  id: confirmDelete.id,
                  successMessage: `Deleted ${confirmDelete.label}.`,
                });
                if (ok) setConfirmDelete(null);
              }}
            />
          )
        }
      />
    );
  }

  // ---------- LIST-BASED CRUD & INBOX SECTIONS ----------
  const q = search.trim().toLowerCase();

  type RowItem = {
    id: string;
    primary: string;
    secondary: string;
    meta: string;
    status: string;
    statusVariant: "success" | "warning" | "error" | "secondary" | "neutral";
    raw: Record<string, unknown>;
  };

  let rows: RowItem[] = [];
  let filterOptions: string[] = ["all"];
  let canCreate = true;
  let resourceName: ResourceName = "events";

  if (section === "events") {
    resourceName = "events";
    filterOptions = ["all", "upcoming", "ongoing", "past"];
    rows = data.events
      .filter((e) => (filter === "all" ? true : e.status === filter))
      .filter((e) => !q || e.title.toLowerCase().includes(q) || e.category.toLowerCase().includes(q))
      .map((e) => ({
        id: e.id,
        primary: e.title,
        secondary: `${e.category} · ${e.venue}`,
        meta: `${e.registered_count}/${e.capacity} seats`,
        status: e.is_published ? e.registration_status : "draft",
        statusVariant: e.registration_status === "open" ? "success" : "warning",
        raw: e as unknown as Record<string, unknown>,
      }));
  } else if (section === "registrations") {
    resourceName = "registrations";
    canCreate = false;
    filterOptions = ["all", "confirmed", "pending", "waitlisted", "cancelled"];
    rows = data.registrations
      .filter((r) => (filter === "all" ? true : r.status === filter))
      .filter(
        (r) =>
          !q ||
          r.full_name.toLowerCase().includes(q) ||
          r.roll_number.toLowerCase().includes(q) ||
          r.email.toLowerCase().includes(q)
      )
      .map((r) => ({
        id: r.id,
        primary: r.roll_number ? `${r.full_name} (${r.roll_number})` : r.full_name,
        secondary: r.branch ? `${r.email} · ${r.branch}` : r.email,
        meta: r.event_title || r.event_id,
        status: r.status,
        statusVariant:
          r.status === "confirmed"
            ? "success"
            : r.status === "cancelled"
            ? "error"
            : "warning",
        raw: r as unknown as Record<string, unknown>,
      }));
  } else if (section === "projects") {
    resourceName = "projects";
    filterOptions = ["all", "Robotics & Hardware", "IoT & Embedded", "Creative Tech", "Software Systems"];
    rows = data.projects
      .filter((p) => (filter === "all" ? true : p.category === filter))
      .filter((p) => !q || p.title.toLowerCase().includes(q))
      .map((p) => ({
        id: p.id,
        primary: p.title,
        secondary: p.category,
        meta: p.status,
        status: p.is_published ? "published" : "draft",
        statusVariant: p.is_published ? "success" : "neutral",
        raw: p as unknown as Record<string, unknown>,
      }));
  } else if (section === "team") {
    resourceName = "team";
    filterOptions = ["all", "faculty", "leadership", "executive", "working_group"];
    rows = data.team
      .filter((t) => (filter === "all" ? true : t.group_type === filter))
      .filter((t) => !q || t.name.toLowerCase().includes(q) || t.role.toLowerCase().includes(q))
      .map((t) => ({
        id: t.id,
        primary: t.name,
        secondary: `${t.role} · ${t.working_group}`,
        meta: `${t.branch} ${t.year_label}`.trim(),
        status: t.is_published ? "visible" : "hidden",
        statusVariant: t.is_published ? "success" : "neutral",
        raw: t as unknown as Record<string, unknown>,
      }));
  } else if (section === "gallery") {
    resourceName = "gallery";
    filterOptions = ["all", "Studio Life", "Hackathons", "Hardware Builds", "Workshops"];
    rows = data.gallery
      .filter((g) => (filter === "all" ? true : g.category === filter))
      .filter((g) => !q || g.title.toLowerCase().includes(q))
      .map((g) => ({
        id: g.id,
        primary: g.title,
        secondary: g.caption,
        meta: `${g.category} · ${g.media_type}`,
        status: g.is_published ? "published" : "hidden",
        statusVariant: g.is_published ? "success" : "neutral",
        raw: g as unknown as Record<string, unknown>,
      }));
  } else if (section === "announcements") {
    resourceName = "announcements";
    filterOptions = ["all", "high", "normal", "low"];
    rows = data.announcements
      .filter((a) => (filter === "all" ? true : a.priority === filter))
      .filter((a) => !q || a.title.toLowerCase().includes(q))
      .map((a) => ({
        id: a.id,
        primary: a.title,
        secondary: `${a.category} · ${a.published_label}`,
        meta: `Priority: ${a.priority}`,
        status: a.is_published ? "published" : "draft",
        statusVariant: a.priority === "high" ? "warning" : "success",
        raw: a as unknown as Record<string, unknown>,
      }));
  } else if (section === "applications") {
    resourceName = "applications";
    canCreate = false;
    filterOptions = ["all", "pending", "shortlisted", "accepted", "declined"];
    rows = data.applications
      .filter((a) => (filter === "all" ? true : a.status === filter))
      .filter(
        (a) =>
          !q ||
          a.full_name.toLowerCase().includes(q) ||
          a.roll_number.toLowerCase().includes(q) ||
          a.primary_track.toLowerCase().includes(q)
      )
      .map((a) => ({
        id: a.id,
        primary: a.roll_number ? `${a.full_name} (${a.roll_number})` : a.full_name,
        secondary: a.branch
          ? `${a.email} · ${a.branch} · ${a.primary_track}`
          : `${a.email} · ${a.primary_track}`,
        meta: formatDateShort(a.created_at),
        status: a.status,
        statusVariant:
          a.status === "accepted"
            ? "success"
            : a.status === "declined"
            ? "error"
            : "warning",
        raw: a as unknown as Record<string, unknown>,
      }));
  } else if (section === "messages") {
    resourceName = "messages";
    canCreate = false;
    filterOptions = ["all", "unread", "read", "replied", "archived"];
    rows = data.messages
      .filter((m) => (filter === "all" ? true : m.status === filter))
      .filter(
        (m) =>
          !q ||
          m.name.toLowerCase().includes(q) ||
          m.subject.toLowerCase().includes(q) ||
          m.email.toLowerCase().includes(q)
      )
      .map((m) => ({
        id: m.id,
        primary: m.subject,
        secondary: `${m.name} (${m.email}) · ${m.topic}`,
        meta: formatDateShort(m.created_at),
        status: m.status,
        statusVariant:
          m.status === "unread"
            ? "warning"
            : m.status === "replied"
            ? "success"
            : "neutral",
        raw: m as unknown as Record<string, unknown>,
      }));
  }

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const memberByEmail = new Map<string, MemberProfileRecord>(
    data.members.map((m) => [m.email.toLowerCase(), m])
  );
  const eventById = new Map(data.events.map((ev) => [ev.id, ev]));

  const toggleableSectionKey =
    section === "events" ||
    section === "projects" ||
    section === "team" ||
    section === "gallery" ||
    section === "announcements"
      ? section
      : null;
  const isSectionPubliclyHidden =
    toggleableSectionKey !== null &&
    !Boolean(data.settings.sections?.[toggleableSectionKey]);

  return (
    <div className="flex flex-col gap-6">
      {toast && <ToastBanner toast={toast} />}

      {isSectionPubliclyHidden && toggleableSectionKey && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-status-warning/50 bg-surface p-4">
          <div className="flex items-center gap-2.5 text-sm text-text-primary">
            <AlertTriangle className="h-4 w-4 shrink-0 text-status-warning" aria-hidden="true" />
            <span>
              The <strong className="capitalize">{toggleableSectionKey}</strong> section is currently{" "}
              <strong>hidden</strong> on the public website (visitors see &ldquo;Coming Soon&rdquo;).
            </span>
          </div>
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={busy}
            onClick={() =>
              void runMutation({
                resource: "settings",
                action: "update",
                payload: { sections: { [toggleableSectionKey]: true } },
                successMessage: `${toggleableSectionKey} is now live on the public website.`,
              })
            }
          >
            Show {toggleableSectionKey} on Website
          </Button>
        </div>
      )}

      {section === "applications" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-strong bg-surface p-4 sm:px-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                BECOME A MEMBER (/JOIN)
              </span>
              <Badge variant={data.settings.membership_open ? "success" : "warning"} mono>
                {data.settings.membership_open ? "accepting applications" : "stopped"}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-text-secondary">
              {data.settings.membership_open
                ? "Signed-in @vishnu.edu.in students can currently submit or update membership applications."
                : "New applications are stopped. Existing applicants can still view their review status."}
            </p>
          </div>
          <Button
            type="button"
            variant={data.settings.membership_open ? "danger" : "primary"}
            size="sm"
            disabled={busy}
            onClick={() =>
              void runMutation({
                resource: "settings",
                action: "update",
                payload: { membership_open: !data.settings.membership_open },
                successMessage: data.settings.membership_open
                  ? "Become a Member intake stopped."
                  : "Become a Member intake turned ON.",
              })
            }
          >
            {data.settings.membership_open ? "Stop Intake" : "Turn On Intake"}
          </Button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {filterOptions.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => {
                setFilter(opt);
                setPage(1);
              }}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer",
                filter === opt
                  ? "bg-accent text-on-accent"
                  : "border border-border bg-surface-secondary text-text-secondary hover:text-text-primary"
              )}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 sm:w-60 sm:flex-none">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search records..."
              className="w-full rounded-full border border-border bg-surface-secondary py-1.5 pr-3 pl-9 text-xs text-text-primary focus:border-accent-secondary focus:outline-none"
            />
          </div>

          {section === "registrations" && (
            <a
              href="/api/admin/registrations/export"
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-secondary px-4 py-2 text-xs font-semibold text-text-primary hover:border-accent-secondary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          )}

          {canCreate && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => openCreateEditor(resourceName)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Item</span>
            </Button>
          )}
        </div>
      </div>

      {/* Records List */}
      {pagedRows.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center">
          <p className="font-display text-lg font-bold text-text-primary">
            No matching records found
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            Adjust your filter or search query, or create a new entry.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pagedRows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={row.statusVariant} mono>
                    {row.status}
                  </Badge>
                  <span className="font-mono text-[11px] text-text-muted">{row.meta}</span>
                </div>
                <h2 className="mt-1.5 truncate font-display text-base font-bold text-text-primary">
                  {row.primary}
                </h2>
                <p className="truncate text-xs text-text-secondary">{row.secondary}</p>
              </div>

              {/* Row Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {section === "registrations" && (
                  <>
                    {(row.raw.status === "pending" || row.raw.status === "waitlisted") && (
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        disabled={busy}
                        onClick={() =>
                          runMutation({
                            resource: "registrations",
                            action: "update",
                            id: row.id,
                            payload: { status: "confirmed" },
                            successMessage: `Approved registration for ${row.primary}.`,
                          })
                        }
                      >
                        Approve
                      </Button>
                    )}
                    <select
                      aria-label={`Registration status for ${row.primary}`}
                      value={String(row.raw.status)}
                      disabled={busy}
                      onChange={(e) =>
                        runMutation({
                          resource: "registrations",
                          action: "update",
                          id: row.id,
                          payload: { status: e.target.value },
                          successMessage: "Registration status updated.",
                        })
                      }
                      className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
                    >
                      <option value="pending">pending</option>
                      <option value="confirmed">confirmed</option>
                      <option value="waitlisted">waitlisted</option>
                      <option value="cancelled">cancelled</option>
                    </select>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const member = memberByEmail.get(String(row.raw.email).toLowerCase());
                        const ev = eventById.get(String(row.raw.event_id));
                        const customMap =
                          (row.raw.custom_responses as Record<string, unknown> | undefined) ?? {};
                        const labelMap = new Map(
                          (ev?.custom_fields ?? []).map((f) => [f.id, f.label])
                        );
                        const customFields = Object.entries(customMap).map(([k, v]) => ({
                          label: labelMap.get(k) || k,
                          value: String(v ?? ""),
                        }));
                        const links: Array<{ label: string; href: string }> = [];
                        if (member?.linkedinUrl) {
                          links.push({ label: "View LinkedIn Profile", href: member.linkedinUrl });
                        }
                        if (member?.resumeFileId) {
                          links.push({
                            label: `Download Resume (${member.resumeFileName || "PDF"})`,
                            href: `/api/profile/files/${member.resumeFileId}?download=1`,
                          });
                        }

                        setDetailModal({
                          title: row.primary,
                          fields: [
                            { label: "Event", value: row.meta },
                            { label: "Status", value: String(row.raw.status) },
                            { label: "Roll Number", value: String(row.raw.roll_number || "Auto-derived") },
                            { label: "Email", value: String(row.raw.email) },
                            { label: "Team", value: String(row.raw.team_name || "Solo") },
                            { label: "Phone", value: String(row.raw.phone || "Not provided") },
                            { label: "Notes", value: String(row.raw.notes || "None") },
                            ...customFields,
                          ],
                          links,
                        });
                      }}
                    >
                      Details
                    </Button>
                  </>
                )}

                {section === "applications" && (
                  <>
                    <select
                      aria-label={`Application status for ${row.primary}`}
                      value={String(row.raw.status)}
                      disabled={busy}
                      onChange={(e) =>
                        runMutation({
                          resource: "applications",
                          action: "update",
                          id: row.id,
                          payload: { status: e.target.value },
                          successMessage: "Application status updated.",
                        })
                      }
                      className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
                    >
                      <option value="pending">pending</option>
                      <option value="shortlisted">shortlisted</option>
                      <option value="accepted">accepted</option>
                      <option value="declined">declined</option>
                    </select>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => {
                        const member = memberByEmail.get(String(row.raw.email).toLowerCase());
                        const links: Array<{ label: string; href: string }> = [];
                        if (member?.linkedinUrl) {
                          links.push({ label: "Member LinkedIn", href: member.linkedinUrl });
                        }
                        if (member?.resumeFileId) {
                          links.push({
                            label: `Download Resume (${member.resumeFileName || "file"})`,
                            href: `/api/profile/files/${member.resumeFileId}?download=1`,
                          });
                        }
                        setDetailModal({
                          title: row.primary,
                          fields: [
                            { label: "Roll Number", value: String(row.raw.roll_number || "Auto-derived") },
                            { label: "Email", value: String(row.raw.email) },
                            { label: "Status", value: String(row.raw.status) },
                            { label: "Track", value: String(row.raw.primary_track) },
                            { label: "Skills / Tools", value: String(row.raw.skills_or_tools) },
                            { label: "Why Join", value: String(row.raw.why_join) },
                            { label: "Portfolio", value: String(row.raw.portfolio_url || "None") },
                          ],
                          links,
                        });
                      }}
                    >
                      Inspect
                    </Button>
                  </>
                )}

                {section === "messages" && (
                  <>
                    <select
                      aria-label={`Message status for ${row.primary}`}
                      value={String(row.raw.status)}
                      disabled={busy}
                      onChange={(e) =>
                        runMutation({
                          resource: "messages",
                          action: "update",
                          id: row.id,
                          payload: { status: e.target.value },
                          successMessage: "Message status updated.",
                        })
                      }
                      className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
                    >
                      <option value="unread">unread</option>
                      <option value="read">read</option>
                      <option value="replied">replied</option>
                      <option value="archived">archived</option>
                    </select>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() =>
                        setDetailModal({
                          title: row.primary,
                          fields: [
                            { label: "From", value: `${row.raw.name} (${row.raw.email})` },
                            { label: "Topic", value: String(row.raw.topic) },
                            { label: "Message", value: String(row.raw.message) },
                          ],
                        })
                      }
                    >
                      Read
                    </Button>
                  </>
                )}

                {section === "events" && (
                  <>
                    <select
                      aria-label={`Event registration status for ${row.primary}`}
                      value={String(row.raw.registration_status || "open")}
                      disabled={busy}
                      onChange={(e) =>
                        runMutation({
                          resource: "events",
                          action: "update",
                          id: row.id,
                          payload: { registration_status: e.target.value },
                          successMessage: `Registration set to ${e.target.value}.`,
                        })
                      }
                      className="rounded-lg border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
                    >
                      <option value="open">open</option>
                      <option value="closing_soon">closing soon</option>
                      <option value="full">full</option>
                      <option value="closed">closed</option>
                    </select>
                    {Boolean(row.raw.slug) && Boolean(row.raw.is_published) && (
                      <Link
                        href={`/events/${String(row.raw.slug)}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-secondary px-2.5 py-1.5 font-mono text-[11px] font-semibold text-text-primary hover:border-accent"
                      >
                        <span>Live</span>
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    )}
                  </>
                )}

                {canCreate && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      disabled={busy}
                      onClick={() =>
                        runMutation({
                          resource: resourceName,
                          action: "update",
                          id: row.id,
                          payload: { is_published: !Boolean(row.raw.is_published) },
                          successMessage: `${row.primary} is now ${
                            Boolean(row.raw.is_published) ? "hidden" : "published"
                          }.`,
                        })
                      }
                    >
                      {Boolean(row.raw.is_published) ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Hide</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Publish</span>
                        </>
                      )}
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditEditor(resourceName, row.raw)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Edit</span>
                    </Button>
                  </>
                )}

                <Button
                  type="button"
                  variant="danger"
                  size="sm"
                  onClick={() =>
                    setConfirmDelete({
                      resource: resourceName,
                      id: row.id,
                      label: row.primary,
                    })
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Delete</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-border pt-4">
          <span className="font-mono text-xs text-text-muted tabular-nums">
            Page {safePage} of {totalPages} ({rows.length} total)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {editorState && (
        <EditorModal
          editorState={editorState}
          busy={busy}
          onClose={() => setEditorState(null)}
          onChange={(key, val) =>
            setEditorState((prev) =>
              prev ? { ...prev, draft: { ...prev.draft, [key]: val } } : null
            )
          }
          onSubmit={handleSaveEditor}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          label={confirmDelete.label}
          note={
            confirmDelete.resource === "events"
              ? "Deleting this event will also permanently delete all student registrations associated with it."
              : undefined
          }
          busy={busy}
          onCancel={() => setConfirmDelete(null)}
          onConfirm={async () => {
            const ok = await runMutation({
              resource: confirmDelete.resource,
              action: "delete",
              id: confirmDelete.id,
              successMessage:
                confirmDelete.resource === "events"
                  ? `Deleted ${confirmDelete.label} and its associated registrations.`
                  : `Deleted ${confirmDelete.label}.`,
            });
            if (ok) setConfirmDelete(null);
          }}
        />
      )}

      {detailModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
        >
          <div className="flex w-full max-w-lg flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-bold text-text-primary">
                {detailModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                aria-label="Close detail dialog"
                className="rounded-lg border border-border bg-surface-secondary p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-3 border-t border-border pt-4">
              {detailModal.fields.map((f) => (
                <div key={f.label}>
                  <span className="block font-mono text-[10px] uppercase text-text-muted">
                    {f.label}
                  </span>
                  <p className="text-sm text-text-primary whitespace-pre-wrap">{f.value}</p>
                </div>
              ))}
              {detailModal.links && detailModal.links.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  {detailModal.links.map((lnk) => (
                    <a
                      key={lnk.href}
                      href={lnk.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border-strong bg-surface-secondary px-3 py-1.5 font-mono text-xs font-semibold text-accent-text hover:border-accent"
                    >
                      {lnk.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function ToastBanner({
  toast,
}: {
  toast: { type: "success" | "error"; text: string };
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2 rounded-xl border px-4 py-3 text-xs font-semibold",
        toast.type === "success"
          ? "border-status-success bg-surface text-status-success"
          : "border-status-error bg-surface text-status-error"
      )}
    >
      {toast.type === "success" ? (
        <CheckCircle2 className="h-4 w-4 shrink-0" />
      ) : (
        <AlertTriangle className="h-4 w-4 shrink-0" />
      )}
      <span>{toast.text}</span>
    </div>
  );
}

function ConfirmDialog({
  label,
  note,
  busy,
  onCancel,
  onConfirm,
}: {
  label: string;
  note?: string;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
    >
      <div className="flex w-full max-w-md flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
        <h3 className="font-display text-lg font-bold text-text-primary">
          Confirm Deletion
        </h3>
        <p className="text-sm text-text-secondary">
          Are you sure you want to permanently remove{" "}
          <span className="font-semibold text-text-primary">{label}</span>?
        </p>
        {note && (
          <p className="rounded-lg border border-status-error/30 bg-status-error/10 px-3 py-2 text-xs text-status-error">
            {note}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="danger" size="sm" disabled={busy} onClick={onConfirm}>
            {busy ? "Deleting..." : "Delete Permanently"}
          </Button>
        </div>
      </div>
    </div>
  );
}

function EditorModal({
  editorState,
  busy,
  onClose,
  onChange,
  onSubmit,
}: {
  editorState: {
    resource: ResourceName;
    mode: "create" | "edit";
    draft: Record<string, unknown>;
  };
  busy: boolean;
  onClose: () => void;
  onChange: (key: string, val: unknown) => void;
  onSubmit: (e: React.FormEvent) => void;
}) {
  const { resource, mode, draft } = editorState;
  const val = (k: string) => String(draft[k] ?? "");
  const boolVal = (k: string) => Boolean(draft[k]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-background/80 p-4 backdrop-blur-sm"
    >
      <form
        onSubmit={onSubmit}
        className={cn(
          "my-auto flex max-h-[92vh] w-full flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-surface p-6",
          resource === "events" ? "max-w-3xl" : "max-w-xl"
        )}
      >
        <div className="flex items-center justify-between border-b border-border pb-3">
          <h3 className="font-display text-lg font-bold capitalize text-text-primary">
            {mode} {resource}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="rounded-lg border border-border bg-surface-secondary p-1.5"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {(resource === "events" ||
          resource === "projects" ||
          resource === "announcements") && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Title
              <input
                required
                value={val("title")}
                onChange={(e) => {
                  onChange("title", e.target.value);
                  if (mode === "create") onChange("slug", slugify(e.target.value));
                }}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Slug
              <input
                required
                value={val("slug")}
                onChange={(e) => onChange("slug", slugify(e.target.value))}
                className={inputBaseClass}
              />
            </label>
          </div>
        )}

        {resource === "events" && (
          <>
            <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 flex flex-col gap-3">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-accent-secondary">
                Step 1 · Core Description &amp; Status
              </span>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Summary
                <input
                  required
                  value={val("summary")}
                  onChange={(e) => onChange("summary", e.target.value)}
                  placeholder="Short 1-line hook shown on event cards"
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Description
                <textarea
                  required
                  rows={3}
                  value={val("description")}
                  onChange={(e) => onChange("description", e.target.value)}
                  placeholder="What students will build, learn, or ship in this session..."
                  className={inputBaseClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Category
                  <select
                    value={val("category")}
                    onChange={(e) => onChange("category", e.target.value)}
                    className={inputBaseClass}
                  >
                    <option value="Hackathon">Hackathon</option>
                    <option value="Workshop">Workshop</option>
                    <option value="Open Lab">Open Lab</option>
                    <option value="Talk">Talk</option>
                    <option value="Build Sprint">Build Sprint</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Lifecycle
                  <select
                    value={val("status")}
                    onChange={(e) => onChange("status", e.target.value)}
                    className={inputBaseClass}
                  >
                    <option value="upcoming">upcoming</option>
                    <option value="ongoing">ongoing</option>
                    <option value="past">past</option>
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Registration
                  <select
                    value={val("registration_status")}
                    onChange={(e) => onChange("registration_status", e.target.value)}
                    className={inputBaseClass}
                  >
                    <option value="open">open</option>
                    <option value="closing_soon">closing_soon</option>
                    <option value="full">full</option>
                    <option value="closed">closed</option>
                  </select>
                </label>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 flex flex-col gap-3">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-accent-secondary">
                Step 2 · Venue, Seats &amp; Cover Image
              </span>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Date Label
                  <input
                    required
                    value={val("event_date_label")}
                    onChange={(e) => onChange("event_date_label", e.target.value)}
                    className={inputBaseClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Venue
                  <input
                    required
                    value={val("venue")}
                    onChange={(e) => onChange("venue", e.target.value)}
                    className={inputBaseClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Capacity
                  <input
                    type="number"
                    min={1}
                    required
                    value={val("capacity")}
                    onChange={(e) => onChange("capacity", Number(e.target.value))}
                    className={inputBaseClass}
                  />
                </label>
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Eligibility
                  <input
                    required
                    value={val("eligibility")}
                    onChange={(e) => onChange("eligibility", e.target.value)}
                    className={inputBaseClass}
                  />
                </label>
                <label className="flex flex-col gap-1 text-xs font-semibold">
                  Cover Image URL
                  <input
                    required
                    value={val("cover_image")}
                    onChange={(e) => onChange("cover_image", e.target.value)}
                    placeholder="/images/event-hackathon.webp"
                    className={inputBaseClass}
                  />
                </label>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase text-text-muted">
                  Quick Presets:
                </span>
                {[
                  { label: "Hackathon", path: "/images/event-hackathon.webp" },
                  { label: "Campus Studio", path: "/images/campus-studio.webp" },
                  { label: "Rover Build", path: "/images/project-rover.webp" },
                  { label: "Hardware Bench", path: "/images/macro-hardware.webp" },
                ].map((preset) => (
                  <button
                    key={preset.path}
                    type="button"
                    onClick={() => onChange("cover_image", preset.path)}
                    className={cn(
                      "rounded-full border px-2.5 py-1 font-mono text-[10px] font-semibold transition-colors cursor-pointer",
                      val("cover_image") === preset.path
                        ? "border-accent bg-accent text-on-accent"
                        : "border-border bg-surface text-text-secondary hover:border-accent"
                    )}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-text-primary">
                <input
                  type="checkbox"
                  checked={boolVal("featured")}
                  onChange={(e) => onChange("featured", e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Featured event on Home page</span>
              </label>
            </div>

            <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 flex flex-col gap-2">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-accent-secondary">
                Step 3 · Registration Form Builder, Prerequisites &amp; Schedule
              </span>
              <AdminEventFieldsEditor
                schedule={
                  Array.isArray(draft.schedule)
                    ? (draft.schedule as Array<{ time: string; title: string; detail: string }>)
                    : []
                }
                requirements={
                  Array.isArray(draft.requirements) ? (draft.requirements as string[]) : []
                }
                customFields={
                  Array.isArray(draft.custom_fields)
                    ? (draft.custom_fields as EventCustomField[])
                    : []
                }
                onChangeSchedule={(next) => onChange("schedule", next)}
                onChangeRequirements={(next) => onChange("requirements", next)}
                onChangeCustomFields={(next) => onChange("custom_fields", next)}
              />
            </div>
          </>
        )}

        {resource === "projects" && (
          <>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Tagline
              <input
                required
                value={val("tagline")}
                onChange={(e) => onChange("tagline", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Description
              <textarea
                required
                rows={3}
                value={val("description")}
                onChange={(e) => onChange("description", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Category
                <select
                  value={val("category")}
                  onChange={(e) => onChange("category", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="Robotics & Hardware">Robotics &amp; Hardware</option>
                  <option value="IoT & Embedded">IoT &amp; Embedded</option>
                  <option value="Creative Tech">Creative Tech</option>
                  <option value="Software Systems">Software Systems</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Build Status
                <select
                  value={val("status")}
                  onChange={(e) => onChange("status", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="Prototype">Prototype</option>
                  <option value="Active Build">Active Build</option>
                  <option value="Shipped">Shipped</option>
                  <option value="Research">Research</option>
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Contributors (comma-separated)
              <input
                value={val("contributorsText")}
                onChange={(e) => onChange("contributorsText", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Technologies (comma-separated)
              <input
                value={val("technologiesText")}
                onChange={(e) => onChange("technologiesText", e.target.value)}
                className={inputBaseClass}
              />
            </label>
          </>
        )}

        {resource === "team" && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Full Name
                <input
                  required
                  value={val("name")}
                  onChange={(e) => onChange("name", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Role Title
                <input
                  required
                  value={val("role")}
                  onChange={(e) => onChange("role", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Group
                <select
                  value={val("group_type")}
                  onChange={(e) => onChange("group_type", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="faculty">faculty</option>
                  <option value="leadership">leadership</option>
                  <option value="executive">executive</option>
                  <option value="working_group">working_group</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Working Group
                <input
                  required
                  value={val("working_group")}
                  onChange={(e) => onChange("working_group", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Branch / Year
                <input
                  value={val("branch")}
                  onChange={(e) => onChange("branch", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Bio
              <textarea
                rows={3}
                value={val("bio")}
                onChange={(e) => onChange("bio", e.target.value)}
                className={inputBaseClass}
              />
            </label>
          </>
        )}

        {resource === "gallery" && (
          <>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Title
              <input
                required
                value={val("title")}
                onChange={(e) => onChange("title", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Caption
              <textarea
                required
                rows={2}
                value={val("caption")}
                onChange={(e) => onChange("caption", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Category
                <select
                  value={val("category")}
                  onChange={(e) => onChange("category", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="Studio Life">Studio Life</option>
                  <option value="Hackathons">Hackathons</option>
                  <option value="Hardware Builds">Hardware Builds</option>
                  <option value="Workshops">Workshops</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Media URL
                <input
                  required
                  value={val("media_url")}
                  onChange={(e) => onChange("media_url", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
          </>
        )}

        {resource === "announcements" && (
          <>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Summary
              <input
                required
                value={val("summary")}
                onChange={(e) => onChange("summary", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Body
              <textarea
                required
                rows={4}
                value={val("body")}
                onChange={(e) => onChange("body", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Category
                <select
                  value={val("category")}
                  onChange={(e) => onChange("category", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="Intake">Intake</option>
                  <option value="Schedule">Schedule</option>
                  <option value="Lab Notice">Lab Notice</option>
                  <option value="Showcase">Showcase</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Priority
                <select
                  value={val("priority")}
                  onChange={(e) => onChange("priority", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="high">high</option>
                  <option value="normal">normal</option>
                  <option value="low">low</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Date Label
                <input
                  required
                  value={val("published_label")}
                  onChange={(e) => onChange("published_label", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
          </>
        )}

        {resource === "adminRoles" && (
          <div className="grid grid-cols-1 gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Administrator Email
              <input
                type="email"
                required
                value={val("email")}
                onChange={(e) => onChange("email", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Full Name
              <input
                required
                value={val("full_name")}
                onChange={(e) => onChange("full_name", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Role
              <select
                value={val("role")}
                onChange={(e) => onChange("role", e.target.value)}
                className={inputBaseClass}
              >
                <option value="super_admin">super_admin</option>
                <option value="admin">admin</option>
                <option value="editor">editor</option>
                <option value="moderator">moderator</option>
              </select>
            </label>
          </div>
        )}

        {resource !== "adminRoles" && (
          <label className="flex items-center gap-2 text-xs font-semibold text-text-primary">
            <input
              type="checkbox"
              checked={boolVal("is_published")}
              onChange={(e) => onChange("is_published", e.target.checked)}
              className="h-4 w-4 rounded border-border accent-accent"
            />
            <span>Published on public website</span>
          </label>
        )}

        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" disabled={busy}>
            {busy ? "Saving..." : "Save Record"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function SettingsSection({
  session,
  data,
  busy,
  toast,
  onSaveSettings,
  onAddRole,
  onDeleteRole,
  onToggleRole,
  editorModal,
  confirmModal,
}: {
  session: AdminSession;
  data: DemoDatabase;
  busy: boolean;
  toast: { type: "success" | "error"; text: string } | null;
  onSaveSettings: (next: Record<string, unknown>) => Promise<boolean>;
  onAddRole: () => void;
  onDeleteRole: (id: string, label: string) => void;
  onToggleRole: (role: DemoDatabase["adminRoles"][number]) => void;
  editorModal: React.ReactNode;
  confirmModal: React.ReactNode;
}) {
  const [settings, setSettings] = useState(data.settings);

  return (
    <div className="flex flex-col gap-8">
      {toast && <ToastBanner toast={toast} />}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void onSaveSettings(settings as unknown as Record<string, unknown>);
        }}
        className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6"
      >
        <h2 className="font-display text-xl font-bold text-text-primary">
          Club &amp; Intake Settings
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Contact Email
            <input
              value={settings.contact_email}
              onChange={(e) => setSettings({ ...settings, contact_email: e.target.value })}
              className={inputBaseClass}
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold">
            Membership Cohort Label
            <input
              value={settings.membership_cohort_label}
              onChange={(e) =>
                setSettings({ ...settings, membership_cohort_label: e.target.value })
              }
              className={inputBaseClass}
            />
          </label>
        </div>
        <label className="flex items-center gap-2 text-xs font-semibold">
          <input
            type="checkbox"
            checked={settings.membership_open}
            onChange={(e) =>
              setSettings({ ...settings, membership_open: e.target.checked })
            }
            className="h-4 w-4 rounded border-border accent-accent"
          />
          <span>Become a Member (/join) ON — Accepting public membership applications</span>
        </label>
        <Button type="submit" variant="primary" size="sm" disabled={busy} className="w-fit">
          {busy ? "Saving..." : "Save Studio Settings"}
        </Button>
      </form>

      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-text-primary">
              Authorized Administrators
            </h2>
            <p className="text-xs text-text-secondary">
              Managed via <code>admin_roles</code>. Only <code>super_admin</code> may add or
              remove coordinators.
            </p>
          </div>
          {session.role === "super_admin" && (
            <Button type="button" variant="primary" size="sm" onClick={onAddRole}>
              <Plus className="h-3.5 w-3.5" />
              <span>Add Admin</span>
            </Button>
          )}
        </div>

        <div className="flex flex-col gap-2.5">
          {data.adminRoles.map((role) => (
            <div
              key={role.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold text-text-primary">{role.full_name}</p>
                <p className="font-mono text-xs text-text-muted">{role.email}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="secondary" mono>
                  {role.role}
                </Badge>
                <Badge variant={role.is_active ? "success" : "neutral"} mono>
                  {role.is_active ? "active" : "disabled"}
                </Badge>
                {session.role === "super_admin" && role.email !== session.email && (
                  <>
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => onToggleRole(role)}
                    >
                      Toggle
                    </Button>
                    <Button
                      type="button"
                      variant="danger"
                      size="sm"
                      onClick={() => onDeleteRole(role.id, role.email)}
                    >
                      Remove
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {editorModal}
      {confirmModal}
    </div>
  );
}
