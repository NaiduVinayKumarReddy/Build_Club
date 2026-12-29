"use client";

import React, { useState } from "react";
import {
  Eye,
  EyeOff,
  Layers,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import { AdminImageInput } from "@/components/admin/AdminImageInput";
import type { ResourceName } from "@/lib/data/admin-mutations";
import type { DemoDatabase } from "@/lib/data/demo-store";
import type {
  CmsComponentBlock,
  CmsComponentItem,
  CmsComponentType,
  CmsTargetPage,
  CmsTargetSlot,
  SiteSectionVisibility,
} from "@/lib/types/domain";
import { cn, slugify } from "@/lib/utilities/cn";

const SECTION_LABELS: Array<{
  key: keyof SiteSectionVisibility;
  label: string;
  desc: string;
}> = [
  { key: "hero", label: "Home Hero", desc: "Headline, introduction and buttons at the top of /" },
  { key: "marquee", label: "Our Build Loop", desc: "Think, Experiment, Build, Break, Create, Repeat strip on /" },
  { key: "disciplines", label: "What We Build Together", desc: "List of the five build tracks on /" },
  { key: "workshop_showcase", label: "Inside the Workshop", desc: "Three gallery photos and the next event on /" },
  { key: "events", label: "Events & Registrations", desc: "Published events on / and /events" },
  { key: "projects", label: "Projects", desc: "Published builds on / and /projects" },
  { key: "team", label: "Team", desc: "Team directory on /team" },
  { key: "mentors", label: "Faculty Mentors", desc: "Faculty coordinator block" },
  { key: "gallery", label: "Gallery", desc: "Workshop photos on / and /gallery" },
  { key: "announcements", label: "Announcements", desc: "Club bulletins on / and /announcements" },
  { key: "journal", label: "Journal", desc: "Build logs on / and /journal" },
  { key: "activities", label: "Activities", desc: "Hands-on tracks on /activities" },
  { key: "join_banner", label: "Join CTA Band", desc: "Closing Join Us band at the bottom of /" },
];

const COMPONENT_TYPES: Array<{ value: CmsComponentType; label: string }> = [
  { value: "banner", label: "Announcement / Notice Banner" },
  { value: "callout_cta", label: "Callout CTA Card" },
  { value: "feature_grid", label: "Feature Cards Grid" },
  { value: "media_split", label: "Split Image + Content" },
  { value: "rich_text", label: "Rich Text / Guide Block" },
  { value: "faq_list", label: "FAQ / Q&A List" },
  { value: "stats_strip", label: "Metrics / Stats Strip" },
];

const TARGET_PAGES: CmsTargetPage[] = [
  "home",
  "about",
  "events",
  "projects",
  "team",
  "gallery",
  "activities",
  "announcements",
  "journal",
  "join",
  "contact",
];

const EMPTY_BLOCK: Omit<CmsComponentBlock, "id" | "created_at" | "updated_at"> = {
  name: "",
  component_type: "callout_cta",
  target_page: "home",
  target_slot: "middle",
  display_order: 1,
  is_visible: true,
  eyebrow: "WORKSHOP UPDATE",
  title: "",
  subtitle: "",
  body: "",
  image_url: null,
  cta_label: null,
  cta_href: null,
  items: [],
};

export function AdminComponentsManager({
  data,
  busy,
  canEditSettings,
  onMutate,
}: {
  data: DemoDatabase;
  busy: boolean;
  canEditSettings: boolean;
  onMutate: (params: {
    resource: ResourceName;
    action: "create" | "update" | "delete";
    id?: string;
    payload?: Record<string, unknown>;
    successMessage: string;
  }) => Promise<boolean>;
}) {
  const [search, setSearch] = useState("");
  const [pageFilter, setPageFilter] = useState<string>("all");
  const [editing, setEditing] = useState<{
    mode: "create" | "edit";
    id?: string;
    draft: Omit<CmsComponentBlock, "id" | "created_at" | "updated_at">;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<{
    id: string;
    label: string;
  } | null>(null);

  const sections = data.settings.sections ?? {};

  const filteredComponents = data.components
    .filter((c) => (pageFilter === "all" ? true : c.target_page === pageFilter))
    .filter(
      (c) =>
        !search.trim() ||
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        c.target_page.toLowerCase().includes(search.toLowerCase())
    );

  async function toggleSection(key: keyof SiteSectionVisibility) {
    const currentVal = sections[key] ?? false;
    await onMutate({
      resource: "settings",
      action: "update",
      payload: {
        sections: { [key]: !currentVal },
      },
      successMessage: `${key.replace("_", " ")} is now ${!currentVal ? "visible" : "hidden"} publicly.`,
    });
  }

  async function handleSaveBlock(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const payload = {
      ...editing.draft,
      image_url: editing.draft.image_url?.trim() || null,
      cta_label: editing.draft.cta_label?.trim() || null,
      cta_href: editing.draft.cta_href?.trim() || null,
      name: editing.draft.name.trim() || slugify(editing.draft.title) || "custom-block",
    };

    const ok = await onMutate({
      resource: "components",
      action: editing.mode === "create" ? "create" : "update",
      id: editing.id,
      payload,
      successMessage:
        editing.mode === "create"
          ? `Inserted "${payload.title}" onto /${payload.target_page === "home" ? "" : payload.target_page}.`
          : `Updated "${payload.title}".`,
    });
    if (ok) setEditing(null);
  }

  return (
    <div className="flex flex-col gap-8">
      {/* 0. Quick Intake Switch: Become a Member (/join) */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-md border border-border-strong bg-surface p-5">
        <div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
              BECOME A MEMBER (/JOIN)
            </span>
            <Badge variant={data.settings.membership_open ? "success" : "warning"} mono>
              {data.settings.membership_open ? "intake open" : "stopped"}
            </Badge>
          </div>
          <h2 className="mt-1 font-display text-lg font-semibold text-text-primary">
            Student Membership Applications
          </h2>
          <p className="text-xs text-text-secondary">
            Turn student membership intake ON or STOP it at any time without affecting existing applications.
          </p>
        </div>
        <Button
          type="button"
          variant={data.settings.membership_open ? "danger" : "primary"}
          size="sm"
          disabled={busy || !canEditSettings}
          onClick={() =>
            void onMutate({
              resource: "settings",
              action: "update",
              payload: { membership_open: !data.settings.membership_open },
              successMessage: data.settings.membership_open
                ? "Become a Member intake stopped."
                : "Become a Member intake is now open.",
            })
          }
        >
          {data.settings.membership_open ? "Stop Applications" : "Turn On Applications"}
        </Button>
      </section>

      {/* 1. Built-in Website Sections Show/Hide */}
      <section className="rounded-md border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
              SITE SECTION VISIBILITY
            </span>
            <h2 className="mt-1 font-display text-xl font-semibold text-text-primary">
              Show or Hide Built-In Website Sections
            </h2>
            <p className="text-xs text-text-secondary">
              Toggle any section live. Turning a section ON displays its published MongoDB items on
              public pages immediately.
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {SECTION_LABELS.map((sec) => {
            const visible = Boolean(sections[sec.key]);
            return (
              <div
                key={sec.key}
                className="flex items-center justify-between gap-3 rounded border border-border bg-surface-secondary p-4"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-text-primary">
                      {sec.label}
                    </span>
                    <Badge variant={visible ? "success" : "neutral"} mono>
                      {visible ? "shown" : "hidden"}
                    </Badge>
                  </div>
                  <p className="mt-1 text-xs text-text-secondary">{sec.desc}</p>
                </div>
                <button
                  type="button"
                  disabled={busy || !canEditSettings}
                  onClick={() => void toggleSection(sec.key)}
                  aria-label={`${visible ? "Hide" : "Show"} ${sec.label}`}
                  className={cn(
                    "inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-1.5 font-label text-label-lg transition-colors cursor-pointer",
                    visible
                      ? "border-status-success/50 bg-surface text-status-success hover:bg-surface-secondary"
                      : "border-border-strong bg-surface text-text-secondary hover:border-accent hover:text-text-primary"
                  )}
                >
                  {visible ? (
                    <>
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Visible</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Hidden</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 2. Custom Reusable Components Builder */}
      <section className="rounded-md border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
              CUSTOM PAGE COMPONENTS
            </span>
            <h2 className="mt-1 font-display text-xl font-semibold text-text-primary">
              Create, Insert, Hide &amp; Delete Components
            </h2>
            <p className="text-xs text-text-secondary">
              Build custom banners, cards, split media blocks, stats, or FAQ lists and insert them
              into any page slot (`top`, `middle`, `bottom`).
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() =>
              setEditing({
                mode: "create",
                draft: {
                  ...EMPTY_BLOCK,
                  display_order: data.components.length + 1,
                },
              })
            }
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Create Component</span>
          </Button>
        </div>

        {/* Filter & Search */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {["all", ...TARGET_PAGES].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPageFilter(p)}
                className={cn(
                  "rounded px-3 py-1 text-xs font-semibold capitalize cursor-pointer",
                  pageFilter === p
                    ? "bg-accent text-on-accent"
                    : "border border-border bg-surface-secondary text-text-secondary hover:text-text-primary"
                )}
              >
                {p}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search components..."
              className="w-full rounded border border-border bg-surface-secondary py-1.5 pr-3 pl-9 text-xs text-text-primary focus:border-accent-secondary focus:outline-none"
            />
          </div>
        </div>

        {filteredComponents.length === 0 ? (
          <div className="mt-6 rounded border border-dashed border-border-strong bg-surface-secondary p-10 text-center">
            <Layers className="mx-auto h-7 w-7 text-text-muted" aria-hidden="true" />
            <p className="mt-2 font-display text-base font-semibold text-text-primary">
              No custom components yet
            </p>
            <p className="mt-1 text-xs text-text-secondary">
              Click &ldquo;Create Component&rdquo; to insert a custom section into any page.
            </p>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            {filteredComponents.map((comp) => (
              <div
                key={comp.id}
                className="flex flex-col justify-between gap-4 rounded border border-border bg-surface-secondary p-4 sm:flex-row sm:items-center"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={comp.is_visible ? "success" : "neutral"} mono>
                      {comp.is_visible ? "visible" : "hidden"}
                    </Badge>
                    <Badge variant="secondary" mono>
                      {comp.component_type}
                    </Badge>
                    <span className="font-mono text-[11px] text-accent-text">
                      /{comp.target_page === "home" ? "" : comp.target_page} · {comp.target_slot} · #
                      {comp.display_order}
                    </span>
                  </div>
                  <h3 className="mt-1.5 truncate font-display text-base font-semibold text-text-primary">
                    {comp.title || comp.name}
                  </h3>
                  <p className="truncate text-xs text-text-secondary">
                    {comp.subtitle || comp.body || comp.name}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={busy}
                    onClick={() =>
                      void onMutate({
                        resource: "components",
                        action: "update",
                        id: comp.id,
                        payload: { is_visible: !comp.is_visible },
                        successMessage: `${comp.title} is now ${!comp.is_visible ? "visible" : "hidden"}.`,
                      })
                    }
                  >
                    {comp.is_visible ? (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Hide</span>
                      </>
                    ) : (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Show</span>
                      </>
                    )}
                  </Button>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setEditing({
                        mode: "edit",
                        id: comp.id,
                        draft: {
                          name: comp.name,
                          component_type: comp.component_type,
                          target_page: comp.target_page,
                          target_slot: comp.target_slot,
                          display_order: comp.display_order,
                          is_visible: comp.is_visible,
                          eyebrow: comp.eyebrow,
                          title: comp.title,
                          subtitle: comp.subtitle,
                          body: comp.body,
                          image_url: comp.image_url,
                          cta_label: comp.cta_label,
                          cta_href: comp.cta_href,
                          items: comp.items ?? [],
                        },
                      })
                    }
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </Button>
                  <Button
                    type="button"
                    variant="danger"
                    size="sm"
                    onClick={() =>
                      setConfirmDelete({ id: comp.id, label: comp.title || comp.name })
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
      </section>

      {/* Component Create / Edit Modal — Fixed Header + Smooth Scroll Body + Fixed Footer */}
      {editing && (
        <AdminDialog label="Component editor" onClose={() => setEditing(null)}>
          <form
            onSubmit={handleSaveBlock}
            className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-md border border-border-strong bg-surface shadow-2xl"
          >
            <div className="flex shrink-0 items-center justify-between border-b border-border bg-surface px-5 py-4 sm:px-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-text-primary">
                  {editing.mode === "create" ? "Create & Insert Component" : "Edit Component"}
                </h3>
                <p className="text-xs text-text-secondary">
                  Insert custom banners, callouts, FAQs, or grids into any public page.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                aria-label="Close component editor"
                className="cursor-pointer rounded-md border border-border bg-surface-secondary p-1.5 text-text-primary hover:border-accent"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div
              data-lenis-prevent
              className="flex flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6"
            >

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Internal Component Name
                <input
                  required
                  value={editing.draft.name}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, name: e.target.value },
                    })
                  }
                  placeholder="e.g. Spring Hackathon Promo"
                  className={inputBaseClass}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                Component Layout Type
                <select
                  value={editing.draft.component_type}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: {
                        ...editing.draft,
                        component_type: e.target.value as CmsComponentType,
                      },
                    })
                  }
                  className={inputBaseClass}
                >
                  {COMPONENT_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Insert On Page
                <select
                  value={editing.draft.target_page}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: {
                        ...editing.draft,
                        target_page: e.target.value as CmsTargetPage,
                      },
                    })
                  }
                  className={inputBaseClass}
                >
                  {TARGET_PAGES.map((p) => (
                    <option key={p} value={p}>
                      /{p === "home" ? "" : p}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                Slot Position
                <select
                  value={editing.draft.target_slot}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: {
                        ...editing.draft,
                        target_slot: e.target.value as CmsTargetSlot,
                      },
                    })
                  }
                  className={inputBaseClass}
                >
                  <option value="top">Top (below banner/hero)</option>
                  <option value="middle">Middle</option>
                  <option value="bottom">Bottom (above footer)</option>
                </select>
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                Order Priority
                <input
                  type="number"
                  min={0}
                  max={999}
                  value={editing.draft.display_order}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: {
                        ...editing.draft,
                        display_order: Number(e.target.value),
                      },
                    })
                  }
                  className={inputBaseClass}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                Eyebrow Label
                <input
                  value={editing.draft.eyebrow}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, eyebrow: e.target.value },
                    })
                  }
                  placeholder="ANNOUNCEMENT / WORKSHOP"
                  className={inputBaseClass}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                Heading / Title
                <input
                  required
                  value={editing.draft.title}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, title: e.target.value },
                    })
                  }
                  placeholder="Visible headline on website"
                  className={inputBaseClass}
                />
              </label>
            </div>

            <label className="flex flex-col gap-1 text-xs font-semibold">
              Subtitle (Optional)
              <input
                value={editing.draft.subtitle}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    draft: { ...editing.draft, subtitle: e.target.value },
                  })
                }
                className={inputBaseClass}
              />
            </label>

            <label className="flex flex-col gap-1 text-xs font-semibold">
              Body Copy
              <textarea
                rows={3}
                value={editing.draft.body}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    draft: { ...editing.draft, body: e.target.value },
                  })
                }
                className={inputBaseClass}
              />
            </label>

            <AdminImageInput
              label="Component Image (Optional)"
              folder="components"
              value={editing.draft.image_url ?? ""}
              onChange={(url) =>
                setEditing({
                  ...editing,
                  draft: { ...editing.draft, image_url: url || null },
                })
              }
              presets={[
                { label: "Campus Studio", path: "/images/campus-studio.webp" },
                { label: "Hackathon", path: "/images/event-hackathon.webp" },
                { label: "Hardware Bench", path: "/images/macro-hardware.webp" },
              ]}
            />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-semibold">
                CTA Button Text (Optional)
                <input
                  value={editing.draft.cta_label ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, cta_label: e.target.value || null },
                    })
                  }
                  placeholder="Register Now"
                  className={inputBaseClass}
                />
              </label>

              <label className="flex flex-col gap-1 text-xs font-semibold">
                CTA Link (/events or https://...)
                <input
                  value={editing.draft.cta_href ?? ""}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, cta_href: e.target.value || null },
                    })
                  }
                  placeholder="/events"
                  className={inputBaseClass}
                />
              </label>
            </div>

            {/* Nested Items (Cards / FAQs / Stats) */}
            {(editing.draft.component_type === "feature_grid" ||
              editing.draft.component_type === "faq_list" ||
              editing.draft.component_type === "stats_strip") && (
              <div className="flex flex-col gap-2 rounded border border-border bg-surface-secondary p-3.5">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] font-bold uppercase text-accent-secondary">
                    Cards / List / Metric Items ({editing.draft.items.length})
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        draft: {
                          ...editing.draft,
                          items: [
                            ...editing.draft.items,
                            { title: "New Item", detail: "", badge: "" },
                          ],
                        },
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Item</span>
                  </Button>
                </div>

                {editing.draft.items.map((item: CmsComponentItem, idx: number) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 rounded-md border border-border bg-surface p-2.5 sm:grid-cols-12"
                  >
                    <input
                      placeholder="Badge (opt)"
                      value={item.badge ?? ""}
                      onChange={(e) => {
                        const next = [...editing.draft.items];
                        next[idx] = { ...item, badge: e.target.value };
                        setEditing({ ...editing, draft: { ...editing.draft, items: next } });
                      }}
                      className={`${inputBaseClass} sm:col-span-3`}
                    />
                    <input
                      placeholder="Title / Metric"
                      value={item.title}
                      onChange={(e) => {
                        const next = [...editing.draft.items];
                        next[idx] = { ...item, title: e.target.value };
                        setEditing({ ...editing, draft: { ...editing.draft, items: next } });
                      }}
                      className={`${inputBaseClass} sm:col-span-4`}
                    />
                    <input
                      placeholder="Description / Label"
                      value={item.detail}
                      onChange={(e) => {
                        const next = [...editing.draft.items];
                        next[idx] = { ...item, detail: e.target.value };
                        setEditing({ ...editing, draft: { ...editing.draft, items: next } });
                      }}
                      className={`${inputBaseClass} sm:col-span-4`}
                    />
                    <button
                      type="button"
                      aria-label="Remove item"
                      onClick={() => {
                        const next = editing.draft.items.filter((_, i) => i !== idx);
                        setEditing({ ...editing, draft: { ...editing.draft, items: next } });
                      }}
                      className="inline-flex items-center justify-center rounded border border-border text-status-error hover:bg-surface-secondary sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            </div>

            <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-border bg-surface-secondary/75 px-5 py-3.5 sm:px-6">
              <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-text-primary">
                <input
                  type="checkbox"
                  checked={editing.draft.is_visible}
                  onChange={(e) =>
                    setEditing({
                      ...editing,
                      draft: { ...editing.draft, is_visible: e.target.checked },
                    })
                  }
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Visible on public website</span>
              </label>

              <div className="flex items-center gap-2">
                <Button type="button" variant="secondary" size="sm" onClick={() => setEditing(null)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm" disabled={busy}>
                  {busy ? "Saving..." : "Save Component"}
                </Button>
              </div>
            </div>
          </form>
        </AdminDialog>
      )}

      {confirmDelete && (
        <AdminDialog label="Delete component" onClose={() => setConfirmDelete(null)}>
          <div className="flex w-full max-w-md flex-col gap-4 rounded-md border border-border bg-surface p-6">
            <h3 className="font-display text-lg font-semibold text-text-primary">
              Delete Component
            </h3>
            <p className="text-sm text-text-secondary">
              Permanently remove component{" "}
              <span className="font-semibold text-text-primary">{confirmDelete.label}</span>?
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="danger"
                size="sm"
                disabled={busy}
                onClick={async () => {
                  const ok = await onMutate({
                    resource: "components",
                    action: "delete",
                    id: confirmDelete.id,
                    successMessage: `Deleted "${confirmDelete.label}".`,
                  });
                  if (ok) setConfirmDelete(null);
                }}
              >
                {busy ? "Deleting..." : "Delete"}
              </Button>
            </div>
          </div>
        </AdminDialog>
      )}
    </div>
  );
}
