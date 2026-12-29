"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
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
import { AdminDialog } from "@/components/admin/AdminDialog";
import type { SaveResult } from "@/components/admin/AdminEventEditor";
import { AdminEventsManager } from "@/components/admin/AdminEventsManager";
import { AdminImageInput } from "@/components/admin/AdminImageInput";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminTeamReview } from "@/components/admin/AdminTeamReview";
import { AdminMembersManager } from "@/components/admin/AdminMembersManager";
import type { AdminSession } from "@/lib/auth/admin-session";
import { can, type AdminAction } from "@/lib/auth/permissions";
import type { DemoDatabase } from "@/lib/data/demo-store";
import type { ResourceName } from "@/lib/data/admin-mutations";
import type { MemberProfileRecord, PaymentStatus } from "@/lib/types/domain";
import { PAYMENT_STATUS, REGISTRATION_STATUS } from "@/lib/utilities/registration-status";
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
  | "journal"
  | "applications"
  | "messages"
  | "settings";

interface AdminWorkspaceProps {
  section: AdminSection;
  session: AdminSession;
  initialData: DemoDatabase;
  /** Opens an empty event editor on arrival. */
  startNew?: boolean;
  /** Shows only the registrations of this event. */
  eventId?: string;
}

/** Sections an administrator can switch off on the public website. */
const HIDEABLE = ["events", "projects", "team", "gallery", "journal", "announcements"] as const;

const PAGE_SIZE = 12;

/** Content that can be drafted, published and archived. */
const PUBLISHABLE: ResourceName[] = [
  "projects",
  "team",
  "gallery",
  "announcements",
  "journal",
];

const RESOURCE_LABELS: Partial<Record<ResourceName, string>> = {
  projects: "project",
  team: "team member",
  gallery: "photo",
  announcements: "announcement",
  journal: "journal entry",
  adminRoles: "administrator",
};

/** Pages staff can open before publishing. */
const PREVIEW_PATHS: Partial<Record<ResourceName, string>> = {
  projects: "/projects",
  journal: "/journal",
};

type LifecycleFilter = "current" | "published" | "drafts" | "archived";

function matchesLifecycle(raw: Record<string, unknown>, lifecycle: LifecycleFilter): boolean {
  if (lifecycle === "archived") return Boolean(raw.is_archived);
  if (raw.is_archived) return false;
  if (lifecycle === "published") return Boolean(raw.is_published);
  if (lifecycle === "drafts") return !raw.is_published;
  return true;
}

function splitList(value: unknown): string[] {
  return String(value ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

export function AdminWorkspace({
  section,
  session,
  initialData,
  startNew = false,
  eventId: initialEventId = "",
}: AdminWorkspaceProps) {
  const [data, setData] = useState<DemoDatabase>(initialData);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [lifecycle, setLifecycle] = useState<LifecycleFilter>("current");
  const [eventId, setEventId] = useState(initialEventId);
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const allowed = (resource: ResourceName, action: AdminAction) =>
    can(session.role, resource, action);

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
    original: Record<string, unknown>;
  } | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Team registration being reviewed
  const [reviewId, setReviewId] = useState<string | null>(null);

  // Detail viewer modal (registrations / applications / messages)
  const [detailModal, setDetailModal] = useState<{
    title: string;
    fields: Array<{ label: string; value: string }>;
    links?: Array<{ label: string; href: string }>;
    /** Private notes on a membership application. */
    notes?: { id: string; value: string };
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

  async function saveRecord(params: {
    resource: ResourceName;
    action: "create" | "update" | "delete";
    id?: string;
    payload?: Record<string, unknown>;
    expectedUpdatedAt?: string;
    successMessage: string;
  }): Promise<SaveResult> {
    // State updates are async, so a fast double click needs a synchronous guard
    if (inFlight.current) return { ok: false, error: "The last change is still being saved." };
    inFlight.current = true;
    setBusy(true);
    setSaveError(null);
    const fail = (error: string, fieldErrors?: Record<string, string>): SaveResult => {
      setSaveError(error);
      notify("error", error);
      return { ok: false, error, fieldErrors };
    };
    try {
      const res = await fetch("/api/admin/resource", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resource: params.resource,
          action: params.action,
          id: params.id,
          payload: params.payload,
          expectedUpdatedAt: params.expectedUpdatedAt,
        }),
      });
      const json = await res.json();
      if (res.status === 401) {
        return fail("Your session has expired. Sign in again in another tab, then save once more.");
      }
      if (!res.ok) {
        // Show what the other person changed before asking for a new decision
        if (res.status === 409 && params.resource === "registrations") {
          await refreshSnapshot().catch(() => undefined);
        }
        return fail(json.error || "The change could not be saved.", json.fieldErrors);
      }

      // The save already succeeded: a failed list refresh must not be reported as a failed save
      await refreshSnapshot().catch(() => undefined);
      notify(
        "success",
        json.liveSync === false
          ? `${params.successMessage} Visitors will see it after reloading the page.`
          : params.successMessage
      );
      return { ok: true, data: json.data };
    } catch {
      return fail("Could not reach the server. Check your connection and try again.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  const runMutation = async (params: Parameters<typeof saveRecord>[0]) =>
    (await saveRecord(params)).ok;

  function openCreateEditor(resource: ResourceName) {
    const defaults: Record<string, Record<string, unknown>> = {
      projects: {
        title: "",
        slug: "",
        tagline: "",
        description: "",
        category: "Robotics & Hardware",
        status: "Prototype",
        contributorsText: "",
        technologiesText: "",
        cover_image: "",
        gallery_images: [],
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
        avatar_url: "",
        github_url: "",
        linkedin_url: "",
        instagram_url: "",
        website_url: "",
        skillsText: "",
        display_order: Math.max(0, ...data.team.map((t) => t.display_order)) + 1,
        is_published: true,
      },
      gallery: {
        title: "",
        caption: "",
        category: "Studio Life",
        event_name: "",
        media_type: "image",
        media_url: "",
        thumbnail_url: "",
        captured_label: "",
        aspect_ratio: "landscape",
        featured: false,
        is_published: true,
      },
      announcements: {
        title: "",
        slug: "",
        summary: "",
        body: "",
        category: "Lab Notice",
        priority: "normal",
        published_label: formatDateShort(new Date().toISOString()),
        is_published: true,
      },
      journal: {
        title: "",
        slug: "",
        excerpt: "",
        content: "",
        category: "Engineering",
        author_name: session.fullName,
        author_role: "",
        cover_image: "",
        featured: false,
        is_published: false,
      },
      adminRoles: {
        email: "",
        full_name: "",
        role: "editor",
        is_active: true,
      },
    };
    const draft = defaults[resource] ?? {};
    setSaveError(null);
    setEditorState({ resource, mode: "create", draft, original: draft });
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
    if (resource === "team") {
      draft.skillsText = Array.isArray(record.skills) ? record.skills.join(", ") : "";
    }
    setSaveError(null);
    setEditorState({ resource, mode: "edit", id: String(record.id), draft, original: draft });
  }

  const eventNames = galleryEvents([
    ...data.events.map((event) => ({ event_name: event.title })),
    ...data.gallery,
  ]);

  async function handleSaveEditor(e: React.FormEvent) {
    e.preventDefault();
    if (!editorState) return;
    const { resource, mode, id, draft, original } = editorState;
    const payload: Record<string, unknown> = { ...draft };
    if (mode === "create" && resource !== "adminRoles") {
      const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      payload.is_published = submitter?.value === "publish";
    }

    if (
      (resource === "projects" ||
        resource === "announcements" ||
        resource === "journal") &&
      typeof payload.title === "string" &&
      !payload.slug
    ) {
      payload.slug = slugify(payload.title);
    }

    if (resource === "projects") {
      payload.contributors = splitList(payload.contributorsText);
      payload.technologies = splitList(payload.technologiesText);
      payload.gallery_images = ((payload.gallery_images as string[] | undefined) ?? []).filter(
        (url) => url.trim()
      );
      delete payload.contributorsText;
      delete payload.technologiesText;
      payload.demo_url = payload.demo_url ? String(payload.demo_url) : null;
      payload.repo_url = payload.repo_url ? String(payload.repo_url) : null;
    }

    if (resource === "team") {
      payload.avatar_url =
        typeof payload.avatar_url === "string" && payload.avatar_url.trim()
          ? payload.avatar_url.trim()
          : null;
      for (const key of ["github_url", "linkedin_url", "instagram_url", "website_url"]) {
        payload[key] = String(payload[key] ?? "").trim() || null;
      }
      payload.skills = splitList(payload.skillsText);
      delete payload.skillsText;
    }

    if (resource === "gallery") {
      payload.thumbnail_url = payload.media_url;
      payload.category = matchExisting(
        String(payload.category ?? ""),
        categorySuggestions(data.gallery)
      );
      payload.event_name = matchExisting(String(payload.event_name ?? ""), eventNames);
    }

    // Send only what this person changed, so the rest of the record keeps its latest values
    const changes =
      mode === "create"
        ? payload
        : Object.fromEntries(
            Object.entries(payload).filter(
              ([key, value]) => JSON.stringify(value) !== JSON.stringify(original[key])
            )
          );
    if (mode === "edit" && Object.keys(changes).length === 0) {
      setEditorState(null);
      return;
    }

    const name = RESOURCE_LABELS[resource] ?? "record";
    const outcome =
      mode === "edit"
        ? "Changes saved."
        : resource === "adminRoles"
          ? "Administrator added."
          : payload.is_published
            ? `Published the ${name}.`
            : `Saved the ${name} as a draft.`;
    const ok = await runMutation({
      resource,
      action: mode === "create" ? "create" : "update",
      id,
      payload: changes,
      expectedUpdatedAt:
        mode === "edit" && typeof original.updated_at === "string"
          ? original.updated_at
          : undefined,
      successMessage: outcome,
    });
    if (ok) setEditorState(null);
  }

  // ---------- OVERVIEW ----------
  if (section === "overview") {
    const open = data.settings.membership_open;
    return (
      <>
        {toast && <ToastBanner toast={toast} />}
        <AdminOverview
          data={data}
          busy={busy}
          allowed={allowed}
          onToggleMembership={() =>
            void runMutation({
              resource: "settings",
              action: "update",
              payload: { membership_open: !open },
              successMessage: open
                ? "Membership applications are closed."
                : "Membership applications are open.",
            })
          }
        />
      </>
    );
  }

  const hiddenKey = (HIDEABLE as readonly string[]).includes(section)
    ? (section as (typeof HIDEABLE)[number])
    : null;
  const hiddenNotice = hiddenKey && !data.settings.sections?.[hiddenKey] && (
    <div className="flex flex-wrap items-center justify-between gap-3 border-l-4 border-workshop-amber bg-warning-container px-4 py-3">
      <p className="flex items-center gap-2.5 text-sm text-on-warning-container">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Visitors cannot see this section yet. The page says “coming soon”.
      </p>
      {allowed("settings", "update") && (
        <Button
          type="button"
          size="sm"
          disabled={busy}
          onClick={() =>
            void runMutation({
              resource: "settings",
              action: "update",
              payload: { sections: { [hiddenKey]: true } },
              successMessage: "This section is now on the website.",
            })
          }
        >
          Show on the website
        </Button>
      )}
    </div>
  );

  // ---------- EVENTS ----------
  if (section === "events") {
    return (
      <div className="flex flex-col gap-6">
        {toast && <ToastBanner toast={toast} />}
        {hiddenNotice}
        <AdminEventsManager
          events={data.events}
          registrations={data.registrations}
          busy={busy}
          startNew={startNew}
          permissions={{
            create: allowed("events", "create"),
            update: allowed("events", "update"),
            delete: allowed("events", "delete"),
            registrations: allowed("registrations", "read"),
            payment: session.role !== "editor",
          }}
          onMutate={saveRecord}
        />
      </div>
    );
  }

  // ---------- COMPONENTS & SECTION VISIBILITY ----------
  if (section === "components") {
    return (
      <div className="flex flex-col gap-6">
        {toast && <ToastBanner toast={toast} />}
        <AdminComponentsManager data={data} busy={busy} canEditSettings={allowed("settings", "update")} onMutate={runMutation} />
      </div>
    );
  }

  // ---------- MEMBERS & RESUMES ----------
  if (section === "members") {
    return (
      <div className="flex flex-col gap-6">
        {toast && <ToastBanner toast={toast} />}
        <AdminMembersManager members={data.members} busy={busy} canUpdate={allowed("members", "update")} onMutate={runMutation} />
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
            successMessage: "Settings saved.",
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
              error={saveError}
              onClose={() => setEditorState(null)}
              onChange={(key, val) =>
                setEditorState((prev) =>
                  prev ? { ...prev, draft: { ...prev.draft, [key]: val } } : null
                )
              }
              onSubmit={handleSaveEditor}
              suggestions={{ categories: categorySuggestions(data.gallery), events: eventNames }}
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
    thumbUrl?: string | null;
    payment?: PaymentStatus;
    raw: Record<string, unknown>;
  };

  let rows: RowItem[] = [];
  let filterOptions: string[] = ["all"];
  let canCreate = true;
  let resourceName: ResourceName = "registrations";

  if (section === "registrations") {
    resourceName = "registrations";
    canCreate = false;
    filterOptions = [
      "all",
      "confirmed",
      "pending",
      "waitlisted",
      "cancelled",
      ...(data.registrations.some((r) => r.payment)
        ? ["payment pending", "payment verified", "payment rejected"]
        : []),
    ];
    rows = data.registrations
      .filter((r) => !eventId || r.event_id === eventId)
      .filter((r) =>
        filter === "all"
          ? true
          : filter.startsWith("payment ")
            ? r.payment?.status === filter.slice(8)
            : r.status === filter
      )
      .filter(
        (r) =>
          !q ||
          [
            r.full_name,
            r.roll_number,
            r.email,
            r.team_name,
            r.code,
            r.pass?.team_id,
            r.payment?.reference,
            ...(r.team_members ?? []).flatMap((m) => [m.full_name, m.roll_number, m.phone]),
          ].some((text) => text?.toLowerCase().includes(q))
      )
      .map((r) => ({
        id: r.id,
        primary: r.team_members
          ? `${r.team_name} (${r.team_members.length} members)`
          : r.roll_number
            ? `${r.full_name} (${r.roll_number})`
            : r.full_name,
        secondary: r.team_members
          ? [
              r.status === "confirmed" && r.pass ? r.pass.team_id : r.code,
              `Submitted ${formatDateShort(r.created_at)}`,
              r.payment && `Ref. ${r.payment.reference}`,
            ]
              .filter(Boolean)
              .join(" · ")
          : r.branch
            ? `${r.email} · ${r.branch}`
            : r.email,
        meta: r.event_title || r.event_id,
        status: r.team_members ? REGISTRATION_STATUS[r.status].label : r.status,
        statusVariant: REGISTRATION_STATUS[r.status].variant,
        payment: r.payment?.status,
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
        thumbUrl: p.cover_image,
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
        secondary: [t.role, t.working_group].filter(Boolean).join(" · "),
        meta: `${t.branch} ${t.year_label}`.trim(),
        status: t.is_published ? "visible" : "hidden",
        statusVariant: t.is_published ? "success" : "neutral",
        thumbUrl: t.avatar_url,
        raw: t as unknown as Record<string, unknown>,
      }));
  } else if (section === "gallery") {
    resourceName = "gallery";
    filterOptions = ["all", ...galleryCategories(data.gallery)];
    // Renaming the last photo of a category removes that category
    const category = filterOptions.includes(filter) ? filter : "all";
    rows = data.gallery
      .filter((g) => category === "all" || matchExisting(g.category, filterOptions) === category)
      .filter((g) => !q || `${g.title} ${g.event_name ?? ""}`.toLowerCase().includes(q))
      .map((g) => ({
        id: g.id,
        primary: g.title,
        secondary: g.caption,
        meta: [g.category, g.event_name, g.media_type].filter(Boolean).join(" · "),
        status: g.is_published ? "published" : "hidden",
        statusVariant: g.is_published ? "success" : "neutral",
        thumbUrl: g.thumbnail_url || g.media_url,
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
  } else if (section === "journal") {
    resourceName = "journal";
    filterOptions = ["all", "Engineering", "Hardware", "Studio Notes", "Community"];
    rows = data.journal
      .filter((j) => (filter === "all" ? true : j.category === filter))
      .filter((j) => !q || j.title.toLowerCase().includes(q) || j.author_name.toLowerCase().includes(q))
      .map((j) => ({
        id: j.id,
        primary: j.title,
        secondary: j.excerpt,
        meta: `${j.category} · ${j.author_name}`,
        status: j.is_published ? "published" : "draft",
        statusVariant: j.is_published ? "success" : "neutral",
        thumbUrl: j.cover_image,
        raw: j as unknown as Record<string, unknown>,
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
        secondary: [a.email, a.branch, a.year_of_study, a.primary_track].filter(Boolean).join(" · "),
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

  const publishable = PUBLISHABLE.includes(resourceName);
  if (publishable) {
    rows = rows
      .filter((row) => matchesLifecycle(row.raw, lifecycle))
      .map((row) =>
        row.raw.is_archived ? { ...row, status: "archived", statusVariant: "neutral" as const } : row
      );
  }
  const itemName = RESOURCE_LABELS[resourceName] ?? "record";
  const canEdit = allowed(resourceName, "update");

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pagedRows = rows.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const memberByEmail = new Map<string, MemberProfileRecord>(
    data.members.map((m) => [m.email.toLowerCase(), m])
  );
  const eventById = new Map(data.events.map((ev) => [ev.id, ev]));
  const reviewed = data.registrations.find((r) => r.id === reviewId);

  return (
    <div className="flex flex-col gap-6">
      {toast && <ToastBanner toast={toast} />}

      {hiddenNotice}

      {section === "applications" && (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border-strong bg-surface p-4 sm:px-5">
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                Join page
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
            disabled={busy || !allowed("settings", "update")}
            onClick={() =>
              void runMutation({
                resource: "settings",
                action: "update",
                payload: { membership_open: !data.settings.membership_open },
                successMessage: data.settings.membership_open
                  ? "Membership applications are closed."
                  : "Membership applications are open.",
              })
            }
          >
            {data.settings.membership_open ? "Close applications" : "Open applications"}
          </Button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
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
                "rounded px-3 py-1.5 text-xs font-semibold capitalize transition-colors cursor-pointer",
                filter === opt
                  ? "bg-accent text-on-accent"
                  : "border border-border bg-surface-secondary text-text-secondary hover:text-text-primary"
              )}
            >
              {opt.replaceAll("_", " ")}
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
              aria-label="Search records"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search records..."
              className="w-full rounded border border-border bg-surface-secondary py-1.5 pr-3 pl-9 text-xs text-text-primary focus:border-accent-secondary focus:outline-none"
            />
          </div>

          {publishable && (
            <select
              aria-label="Filter by publishing state"
              value={lifecycle}
              onChange={(e) => {
                setLifecycle(e.target.value as LifecycleFilter);
                setPage(1);
              }}
              className="rounded border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
            >
              <option value="current">Drafts and published</option>
              <option value="published">Published</option>
              <option value="drafts">Drafts</option>
              <option value="archived">Archived</option>
            </select>
          )}

          {section === "registrations" && data.events.length > 0 && (
            <select
              aria-label="Show registrations for"
              value={eventId}
              onChange={(e) => {
                setEventId(e.target.value);
                setPage(1);
              }}
              className="max-w-full rounded border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary sm:max-w-60"
            >
              <option value="">All events</option>
              {data.events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
          )}

          {section === "registrations" && (
            <a
              href={`/api/admin/registrations/export${eventId ? `?eventId=${encodeURIComponent(eventId)}` : ""}`}
              className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-secondary px-4 py-2 text-xs font-semibold text-text-primary hover:border-accent-secondary"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </a>
          )}

          {canCreate && allowed(resourceName, "create") && (
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => openCreateEditor(resourceName)}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New {itemName}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Records List */}
      {pagedRows.length === 0 ? (
        <div className="rounded-md border border-border bg-surface p-12 text-center">
          <p className="font-display text-lg font-semibold text-text-primary">
            {search || filter !== "all" || lifecycle !== "current" || eventId
              ? "Nothing matches these filters"
              : "Nothing here yet"}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {search || filter !== "all" || lifecycle !== "current" || eventId
              ? "Try a different filter or search."
              : canCreate
                ? `Create the first ${itemName} to get started.`
                : "New submissions from students will show up here."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {pagedRows.map((row) => (
            <div
              key={row.id}
              className="flex flex-col justify-between gap-4 rounded-md border border-border bg-surface p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {row.thumbUrl && (
                  <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded border border-border bg-surface-secondary">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={row.thumbUrl}
                      alt=""
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={row.statusVariant} mono>
                      {row.status}
                    </Badge>
                    {row.payment && (
                      <Badge variant={PAYMENT_STATUS[row.payment].variant} mono>
                        Payment {PAYMENT_STATUS[row.payment].label}
                      </Badge>
                    )}
                    <span className="font-mono text-[11px] text-text-muted">{row.meta}</span>
                  </div>
                  <h2 className="mt-1.5 truncate font-display text-base font-semibold text-text-primary">
                    {row.primary}
                  </h2>
                  <p className="truncate text-xs text-text-secondary">{row.secondary}</p>
                </div>
              </div>

              {/* Row Actions */}
              <div className="flex flex-wrap items-center gap-2">
                {section === "registrations" && Boolean(row.raw.team_members) && (
                  <Button
                    type="button"
                    variant={row.payment === "pending" ? "primary" : "secondary"}
                    size="sm"
                    onClick={() => setReviewId(row.id)}
                  >
                    Review<span className="sr-only"> {row.primary}</span>
                  </Button>
                )}
                {section === "registrations" && !row.raw.team_members && (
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
                      className="rounded-md border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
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
                      className="rounded-md border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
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
                            { label: "Branch", value: String(row.raw.branch || "Not given") },
                            { label: "Year", value: String(row.raw.year_of_study || "Not given") },
                            { label: "Track", value: String(row.raw.primary_track) },
                            { label: "Skills / Tools", value: String(row.raw.skills_or_tools) },
                            { label: "Why Join", value: String(row.raw.why_join) },
                            { label: "Portfolio", value: String(row.raw.portfolio_url || "None") },
                          ],
                          links,
                          notes: allowed("applications", "update")
                            ? { id: row.id, value: String(row.raw.reviewer_notes ?? "") }
                            : undefined,
                        });
                      }}
                    >
                      Review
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
                      className="rounded-md border border-border bg-surface-secondary px-2.5 py-1.5 text-xs text-text-primary"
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
                      onClick={() => {
                        setDetailModal({
                          title: row.primary,
                          fields: [
                            { label: "From", value: `${row.raw.name} (${row.raw.email})` },
                            { label: "Topic", value: String(row.raw.topic) },
                            { label: "Message", value: String(row.raw.message) },
                          ],
                          links: [
                            {
                              label: "Reply by email",
                              href: `mailto:${row.raw.email}?subject=${encodeURIComponent(`Re: ${row.primary}`)}`,
                            },
                          ],
                        });
                        if (row.raw.status === "unread" && allowed("messages", "update")) {
                          void runMutation({
                            resource: "messages",
                            action: "update",
                            id: row.id,
                            payload: { status: "read" },
                            successMessage: "Marked as read.",
                          });
                        }
                      }}
                    >
                      Read
                    </Button>
                  </>
                )}

                {PREVIEW_PATHS[resourceName] && Boolean(row.raw.slug) && (
                  <Link
                    href={`${PREVIEW_PATHS[resourceName]}/${String(row.raw.slug)}`}
                    target="_blank"
                    className="inline-flex items-center gap-1 rounded border border-border bg-surface-secondary px-2.5 py-1.5 font-label text-label-lg text-text-primary hover:border-accent"
                  >
                    <span>{row.raw.is_published ? "View" : "Preview"}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}

                {canCreate && canEdit && (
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
                    {publishable && (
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
                            payload: { is_archived: !row.raw.is_archived },
                            successMessage: row.raw.is_archived
                              ? `${row.primary} restored as a draft.`
                              : `${row.primary} archived and removed from the website.`,
                          })
                        }
                      >
                        {row.raw.is_archived ? (
                          <ArchiveRestore className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{row.raw.is_archived ? "Restore" : "Archive"}</span>
                      </Button>
                    )}
                  </>
                )}

                {allowed(resourceName, "delete") && (
                <Button
                  type="button"
                  variant="secondary"
                    className="text-status-error"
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
                )}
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
          error={saveError}
              onClose={() => setEditorState(null)}
          onChange={(key, val) =>
            setEditorState((prev) =>
              prev ? { ...prev, draft: { ...prev.draft, [key]: val } } : null
            )
          }
          onSubmit={handleSaveEditor}
              suggestions={{ categories: categorySuggestions(data.gallery), events: eventNames }}
        />
      )}

      {confirmDelete && (
        <ConfirmDialog
          label={confirmDelete.label}
          note={
            publishable
              ? "This cannot be undone. To take it off the website and keep it, use Archive."
              : "This cannot be undone."
          }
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
      )}

      {reviewed && (
        <AdminTeamReview
          registration={reviewed}
          event={eventById.get(reviewed.event_id)}
          busy={busy}
          canUpdate={allowed("registrations", "update")}
          onUpdate={(payload, successMessage) =>
            saveRecord({
              resource: "registrations",
              action: "update",
              id: reviewed.id,
              payload,
              expectedUpdatedAt: reviewed.updated_at,
              successMessage,
            })
          }
          onClose={() => setReviewId(null)}
        />
      )}

      {detailModal && (
        <AdminDialog label={detailModal.title} onClose={() => setDetailModal(null)}>
          <div className="flex max-h-full w-full max-w-lg flex-col gap-4 overflow-y-auto overscroll-contain rounded-md border border-border bg-surface p-6">
            <div className="flex items-start justify-between gap-4">
              <h3 className="font-display text-lg font-semibold text-text-primary">
                {detailModal.title}
              </h3>
              <button
                type="button"
                onClick={() => setDetailModal(null)}
                aria-label="Close detail dialog"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border bg-surface-secondary"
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
              {detailModal.notes && (
                <form
                  className="flex flex-col items-start gap-2 border-t border-border pt-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const notes = String(new FormData(e.currentTarget).get("notes") ?? "");
                    void runMutation({
                      resource: "applications",
                      action: "update",
                      id: detailModal.notes!.id,
                      payload: { reviewer_notes: notes.trim() || null },
                      successMessage: "Notes saved.",
                    });
                  }}
                >
                  <label className="flex w-full flex-col gap-1 text-sm font-semibold">
                    Private notes for reviewers
                    <textarea
                      name="notes"
                      rows={3}
                      maxLength={1000}
                      defaultValue={detailModal.notes.value}
                      className={inputBaseClass}
                    />
                  </label>
                  <Button type="submit" variant="secondary" size="sm" disabled={busy}>
                    Save notes
                  </Button>
                </form>
              )}
              {detailModal.links && detailModal.links.length > 0 && (
                <div className="flex flex-wrap gap-2 border-t border-border pt-3">
                  {detailModal.links.map((lnk) => (
                    <a
                      key={lnk.href}
                      href={lnk.href}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-surface-secondary px-3 py-1.5 font-label text-label-lg text-accent-text hover:border-accent"
                    >
                      {lnk.label}
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </AdminDialog>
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
      role={toast.type === "error" ? "alert" : "status"}
      className={cn(
        "fixed right-4 bottom-4 z-[70] flex max-w-[min(420px,calc(100vw-2rem))] items-center gap-2 rounded border px-4 py-3 text-sm font-semibold shadow-xl",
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
    <AdminDialog label="Confirm deletion" onClose={onCancel}>
      <div className="flex w-full max-w-md flex-col gap-4 rounded-md border border-border bg-surface p-6">
        <h3 className="font-display text-lg font-semibold text-text-primary">
          Delete for good?
        </h3>
        <p className="text-sm text-text-secondary">
          <span className="font-semibold text-text-primary">{label}</span> will be erased.
        </p>
        {note && (
          <p className="rounded-md border border-status-error/30 bg-status-error/10 px-3 py-2 text-xs text-status-error">
            {note}
          </p>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" size="sm" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="button" variant="danger" size="sm" disabled={busy} onClick={onConfirm}>
            {busy ? "Deleting…" : "Delete permanently"}
          </Button>
        </div>
      </div>
    </AdminDialog>
  );
}

function EditorModal({
  editorState,
  busy,
  error,
  onClose,
  onChange,
  onSubmit,
  suggestions,
}: {
  editorState: {
    resource: ResourceName;
    mode: "create" | "edit";
    draft: Record<string, unknown>;
    original: Record<string, unknown>;
  };
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onChange: (key: string, val: unknown) => void;
  onSubmit: (e: React.FormEvent) => void;
  suggestions: { categories: string[]; events: string[] };
}) {
  const { resource, mode, draft } = editorState;
  const val = (k: string) => String(draft[k] ?? "");
  const boolVal = (k: string) => Boolean(draft[k]);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const photos = Array.isArray(draft.gallery_images) ? (draft.gallery_images as string[]) : [];

  const dirty = JSON.stringify(draft) !== JSON.stringify(editorState.original);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function requestClose() {
    if (!dirty) onClose();
    else setConfirmDiscard(true);
  }

  return (
    <AdminDialog label={`${mode === "create" ? "Create" : "Edit"} record`} onClose={requestClose}>
      <form
        onSubmit={onSubmit}
        className={cn(
          "flex max-h-[90vh] w-full flex-col overflow-hidden rounded-md border border-border-strong bg-surface shadow-2xl",
          "max-w-2xl"
        )}
      >
        {/* Pinned Top Header */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4 sm:px-6">
          <div>
            <h3 className="font-display text-lg font-semibold capitalize text-text-primary">
              {mode === "create" ? "New" : "Edit"} {RESOURCE_LABELS[resource] ?? "record"}
            </h3>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close editor"
            className="cursor-pointer rounded-md border border-border bg-surface-secondary p-1.5 text-text-primary hover:border-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Content Body */}
        <div
          data-lenis-prevent
          className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
        >

        {(resource === "projects" ||
          resource === "journal" ||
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
              Web address
              <input
                required
                value={val("slug")}
                onChange={(e) => onChange("slug", slugify(e.target.value))}
                className={inputBaseClass}
              />
            </label>
          </div>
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
            <AdminImageInput
              label="Cover Image"
              folder="projects"
              required
              value={val("cover_image")}
              onChange={(url) => onChange("cover_image", url)}
              presets={[
                { label: "Rover", path: "/images/project-rover.webp" },
                { label: "LoRa Mesh", path: "/images/project-mesh.webp" },
                { label: "Kinetic", path: "/images/project-kinetic.webp" },
              ]}
            />
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Technologies (comma-separated)
              <input
                value={val("technologiesText")}
                onChange={(e) => onChange("technologiesText", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Live demo link (optional)
                <input
                  type="url"
                  placeholder="https://…"
                  value={val("demo_url")}
                  onChange={(e) => onChange("demo_url", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Source code link (optional)
                <input
                  type="url"
                  placeholder="https://github.com/…"
                  value={val("repo_url")}
                  onChange={(e) => onChange("repo_url", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Build notes (optional)
              <textarea
                rows={3}
                value={val("build_notes")}
                onChange={(e) => onChange("build_notes", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold">Build photos</span>
              {photos.map((url, index) => (
                <div key={index} className="flex flex-col gap-1">
                  <AdminImageInput
                    label={`Photo ${index + 1}`}
                    folder="projects"
                    value={url}
                    onChange={(next) =>
                      onChange(
                        "gallery_images",
                        photos.map((p, i) => (i === index ? next : p))
                      )
                    }
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange(
                        "gallery_images",
                        photos.filter((_, i) => i !== index)
                      )
                    }
                    className="w-fit cursor-pointer py-1 text-xs font-semibold text-status-error hover:underline"
                  >
                    Remove photo {index + 1}
                  </button>
                </div>
              ))}
              {photos.length < 12 && (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-fit"
                  onClick={() => onChange("gallery_images", [...photos, ""])}
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Add photo</span>
                </Button>
              )}
            </div>
            <label className="flex items-center gap-2 text-xs font-semibold text-text-primary">
              <input
                type="checkbox"
                checked={boolVal("featured")}
                onChange={(e) => onChange("featured", e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              <span>Feature this project on the home page</span>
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
            <AdminImageInput
              label="Member Photo (Optional)"
              folder="team"
              value={val("avatar_url")}
              onChange={(url) => onChange("avatar_url", url)}
              helperText="Upload a portrait from your computer or paste an image link (leave empty to show initials badge)."
            />
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Group
                <select
                  value={val("group_type")}
                  onChange={(e) => onChange("group_type", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="faculty">Faculty</option>
                  <option value="leadership">Leadership</option>
                  <option value="executive">Executive</option>
                  <option value="working_group">Working group</option>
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
                Department
                <input
                  value={val("branch")}
                  onChange={(e) => onChange("branch", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Academic year or tenure
                <input
                  value={val("year_label")}
                  onChange={(e) => onChange("year_label", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                LinkedIn URL (Optional)
                <input
                  type="url"
                  value={val("linkedin_url")}
                  onChange={(e) => onChange("linkedin_url", e.target.value)}
                  placeholder="https://linkedin.com/in/..."
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                GitHub URL (Optional)
                <input
                  type="url"
                  value={val("github_url")}
                  onChange={(e) => onChange("github_url", e.target.value)}
                  placeholder="https://github.com/..."
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Instagram URL (Optional)
                <input
                  type="url"
                  value={val("instagram_url")}
                  onChange={(e) => onChange("instagram_url", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Website (Optional)
                <input
                  type="url"
                  value={val("website_url")}
                  onChange={(e) => onChange("website_url", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Skills (comma-separated)
                <input
                  value={val("skillsText")}
                  onChange={(e) => onChange("skillsText", e.target.value)}
                  placeholder="KiCad, ROS 2, welding"
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Display order (lowest first)
                <input
                  type="number"
                  min={0}
                  required
                  value={val("display_order")}
                  onChange={(e) => onChange("display_order", Number(e.target.value))}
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
            <TeamCardPreview draft={draft} />
          </>
        )}

        {resource === "gallery" && (
          <>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                Captured Date / Tag
                <input
                  value={val("captured_label")}
                  onChange={(e) => onChange("captured_label", e.target.value)}
                  placeholder="e.g. Autumn Lab · Oct"
                  className={inputBaseClass}
                />
              </label>
            </div>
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
            <AdminImageInput
              label="Gallery Photo / Media"
              folder="gallery"
              required
              value={val("media_url")}
              onChange={(url) => onChange("media_url", url)}
              presets={[
                { label: "Campus Studio", path: "/images/campus-studio.webp" },
                { label: "Hackathon", path: "/images/event-hackathon.webp" },
                { label: "Soldering", path: "/images/macro-soldering.webp" },
                { label: "ESP32 Lab", path: "/images/macro-esp32.webp" },
              ]}
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Category
                <input
                  value={val("category")}
                  onChange={(e) => onChange("category", e.target.value)}
                  list="gallery-categories"
                  required
                  minLength={2}
                  maxLength={40}
                  className={inputBaseClass}
                />
                <span className="font-normal text-text-secondary">Pick one, or type a new name to add a category.</span>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Event name
                <input
                  value={val("event_name")}
                  onChange={(e) => onChange("event_name", e.target.value)}
                  list="gallery-events"
                  maxLength={120}
                  placeholder="Optional"
                  className={inputBaseClass}
                />
                <span className="font-normal text-text-secondary">Pick an event, or type any name.</span>
              </label>
              <datalist id="gallery-categories">
                {suggestions.categories.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
              <datalist id="gallery-events">
                {suggestions.events.map((name) => (
                  <option key={name} value={name} />
                ))}
              </datalist>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Media Type
                <select
                  value={val("media_type") || "image"}
                  onChange={(e) => onChange("media_type", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="image">Image</option>
                  <option value="video">Video URL (.mp4)</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Aspect Ratio
                <select
                  value={val("aspect_ratio") || "landscape"}
                  onChange={(e) => onChange("aspect_ratio", e.target.value)}
                  className={inputBaseClass}
                >
                  <option value="landscape">Landscape</option>
                  <option value="square">Square</option>
                  <option value="portrait">Portrait</option>
                </select>
              </label>
            </div>
          </>
        )}

        {resource === "journal" && (
          <>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Excerpt
              <textarea
                required
                rows={2}
                maxLength={360}
                value={val("excerpt")}
                onChange={(e) => onChange("excerpt", e.target.value)}
                className={inputBaseClass}
              />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold">
              Article
              <textarea
                required
                rows={12}
                value={val("content")}
                onChange={(e) => onChange("content", e.target.value)}
                className={cn(inputBaseClass, "leading-relaxed")}
              />
              <span className="font-normal text-text-secondary">
                Leave a blank line between paragraphs. Start a line with &ldquo;## &rdquo; for a
                heading or &ldquo;- &rdquo; for a list.
              </span>
            </label>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Category
                <select
                  value={val("category")}
                  onChange={(e) => onChange("category", e.target.value)}
                  className={inputBaseClass}
                >
                  <option>Engineering</option>
                  <option>Hardware</option>
                  <option>Studio Notes</option>
                  <option>Community</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Author
                <input
                  required
                  value={val("author_name")}
                  onChange={(e) => onChange("author_name", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Author role (optional)
                <input
                  value={val("author_role")}
                  onChange={(e) => onChange("author_role", e.target.value)}
                  className={inputBaseClass}
                />
              </label>
            </div>
            <AdminImageInput
              label="Cover Image"
              folder="journal"
              required
              value={val("cover_image")}
              onChange={(url) => onChange("cover_image", url)}
            />
            <label className="flex items-center gap-2 text-xs font-semibold text-text-primary">
              <input
                type="checkbox"
                checked={boolVal("featured")}
                onChange={(e) => onChange("featured", e.target.checked)}
                className="h-4 w-4 accent-accent"
              />
              <span>Pin to the top of the journal</span>
            </label>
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
                <option value="super_admin">Super admin</option>
                <option value="admin">Admin</option>
                <option value="editor">Editor: content only</option>
                <option value="moderator">Moderator: registrations, applications, messages</option>
              </select>
            </label>
          </div>
        )}

        </div>

        {/* Pinned Bottom Footer — Always Visible Without Scrolling */}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-secondary/75 px-5 py-3.5 sm:px-6">
          {error && (
            <p role="alert" className="w-full text-sm font-semibold text-status-error">
              {error}
            </p>
          )}
          {confirmDiscard && (
            <div role="alert" className="flex w-full flex-wrap items-center gap-3 text-sm">
              <span className="font-semibold">Discard your unsaved changes?</span>
              <Button type="button" variant="danger" size="sm" onClick={onClose}>
                Discard
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDiscard(false)}
              >
                Keep editing
              </Button>
            </div>
          )}
          <div>
            {mode === "edit" && resource !== "adminRoles" && !draft.is_archived && (
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-text-primary">
                <input
                  type="checkbox"
                  checked={boolVal("is_published")}
                  onChange={(e) => onChange("is_published", e.target.checked)}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Published on public website</span>
              </label>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={requestClose}>
              Cancel
            </Button>
            {mode === "create" && resource !== "adminRoles" && (
              <Button type="submit" value="draft" variant="secondary" size="sm" disabled={busy}>
                Save draft
              </Button>
            )}
            <Button type="submit" value="publish" variant="primary" size="sm" disabled={busy}>
              {busy
                ? "Saving…"
                : mode === "edit"
                  ? "Save changes"
                  : resource === "adminRoles"
                    ? "Add administrator"
                    : "Publish"}
            </Button>
          </div>
        </div>
      </form>
    </AdminDialog>
  );
}

type SettingsTextKey =
  | "hero_tagline"
  | "hero_intro"
  | "footer_blurb"
  | "address"
  | "faculty_name"
  | "faculty_role"
  | "faculty_email"
  | "github_url"
  | "instagram_url"
  | "linkedin_url"
  | "discord_url";

const SETTINGS_TEXT_FIELDS: Array<{
  key: SettingsTextKey;
  label: string;
  type?: "url" | "email";
  multiline?: boolean;
}> = [
  { key: "hero_tagline", label: "Home page tagline" },
  { key: "hero_intro", label: "Home page introduction", multiline: true },
  { key: "footer_blurb", label: "Footer description", multiline: true },
  { key: "address", label: "Address" },
  { key: "faculty_name", label: "Faculty contact name" },
  { key: "faculty_role", label: "Faculty contact role" },
  { key: "faculty_email", label: "Faculty contact email", type: "email" },
  { key: "github_url", label: "GitHub", type: "url" },
  { key: "instagram_url", label: "Instagram", type: "url" },
  { key: "linkedin_url", label: "LinkedIn", type: "url" },
  { key: "discord_url", label: "Discord", type: "url" },
];

function TeamCardPreview({ draft }: { draft: Record<string, unknown> }) {
  const name = String(draft.name || "Full name");
  const photo = String(draft.avatar_url || "");
  const skills = splitList(draft.skillsText);
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-semibold">Preview</span>
      <div className="flex gap-4 border border-border bg-background p-4">
        <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-accent/70 bg-surface-secondary font-display text-lg font-semibold text-accent-text">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photo} alt="" className="h-full w-full object-cover" />
          ) : (
            name
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0]?.toUpperCase())
              .join("")
          )}
        </div>
        <div className="min-w-0 text-sm">
          <p className="font-display text-lg font-semibold">{name}</p>
          <p className="text-accent-secondary">{String(draft.role || "Role")}</p>
          <p className="mt-1 text-xs text-text-muted">
            {[draft.branch, draft.year_label].filter(Boolean).join(" · ")}
          </p>
          {Boolean(draft.bio) && <p className="mt-2 text-text-secondary">{String(draft.bio)}</p>}
          {skills.length > 0 && <p className="mt-2 text-xs text-text-muted">{skills.join(" / ")}</p>}
        </div>
      </div>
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
  const text = (key: SettingsTextKey) => ({
    value: settings[key] ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setSettings({ ...settings, [key]: e.target.value }),
    className: inputBaseClass,
  });

  return (
    <div className="flex flex-col gap-8">
      {toast && <ToastBanner toast={toast} />}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          // Section switches live on another page; sending them here would undo newer changes
          void onSaveSettings({
            membership_open: settings.membership_open,
            membership_cohort_label: settings.membership_cohort_label,
            contact_email: settings.contact_email,
            ...Object.fromEntries(SETTINGS_TEXT_FIELDS.map((f) => [f.key, settings[f.key] ?? ""])),
          });
        }}
        className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6"
      >
        <h2 className="font-display text-xl font-semibold text-text-primary">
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
        <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-2">
          <p className="text-sm text-text-secondary sm:col-span-2">
            Text and links shown across the website. Leave a field empty to use the default.
          </p>
          {SETTINGS_TEXT_FIELDS.map((field) => (
            <label key={field.key} className="flex flex-col gap-1 text-xs font-semibold">
              {field.label}
              {field.multiline ? (
                <textarea rows={3} {...text(field.key)} />
              ) : (
                <input type={field.type ?? "text"} {...text(field.key)} />
              )}
            </label>
          ))}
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
          <span>Accept membership applications on the Join page</span>
        </label>
        <Button type="submit" variant="primary" size="sm" disabled={busy} className="w-fit">
          {busy ? "Saving…" : "Save settings"}
        </Button>
      </form>

      <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-text-primary">
              Authorized Administrators
            </h2>
            <p className="text-xs text-text-secondary">
              Only a super admin can add or remove people here.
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
              className="flex flex-wrap items-center justify-between gap-3 rounded border border-border bg-surface-secondary px-4 py-3"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-primary">{role.full_name}</p>
                <p className="font-mono text-xs break-all text-text-muted">{role.email}</p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="secondary" mono>
                  {role.role.replace("_", " ")}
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
}import {
  categorySuggestions,
  galleryCategories,
  galleryEvents,
  matchExisting,
} from "@/lib/utilities/gallery";

