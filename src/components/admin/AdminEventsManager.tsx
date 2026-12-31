"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ExternalLink, MoreHorizontal, Pencil, Plus, Search } from "lucide-react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminEventEditor, type PaymentMode, type SaveResult } from "@/components/admin/AdminEventEditor";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import type { ClubEvent, EventRegistration } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";
import {
  duplicateEventDraft,
  emptyEventDraft,
  toEventDraft,
  type EventDraft,
} from "@/lib/utilities/event-draft";
import {
  REGISTRATION_LABELS,
  automaticStage,
  formatIst,
  getRegistrationState,
  sortEventsForDisplay,
  withCurrentLifecycle,
} from "@/lib/utilities/event-time";

type View = "current" | "past" | "drafts" | "archived";

const VIEWS: Array<{ id: View; label: string; empty: string }> = [
  { id: "current", label: "Upcoming", empty: "No upcoming events are published." },
  { id: "past", label: "Past", empty: "Published events move here by themselves when they end." },
  {
    id: "drafts",
    label: "Drafts",
    empty: "No drafts. Unfinished events wait here until you publish.",
  },
  { id: "archived", label: "Archived", empty: "Nothing is archived." },
];

function viewOf(event: ClubEvent): View {
  if (event.is_archived) return "archived";
  if (!event.is_published) return "drafts";
  return withCurrentLifecycle(event).status === "past" ? "past" : "current";
}

export type EventMutation = (args: {
  resource: "events";
  action: "create" | "update" | "delete";
  id?: string;
  payload?: Record<string, unknown>;
  expectedUpdatedAt?: string;
  successMessage: string;
}) => Promise<SaveResult>;

interface MenuItem {
  label: string;
  onSelect: () => void;
  danger?: boolean;
}

function ActionMenu({
  label,
  items,
  disabled,
}: {
  label: string;
  items: MenuItem[];
  disabled: boolean;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(e) => {
        if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key !== "Escape" || !open) return;
        e.stopPropagation();
        setOpen(false);
        button.current?.focus();
      }}
    >
      <button
        ref={button}
        type="button"
        aria-label={label}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
        className="inline-flex h-9 w-9 items-center justify-center rounded border border-border-strong hover:bg-surface-secondary"
      >
        <MoreHorizontal className="h-4 w-4" aria-hidden="true" />
      </button>
      {open && (
        <ul className="menu-enter absolute top-full right-0 z-20 mt-1 w-56 rounded border border-border-strong bg-surface-elevated py-1 shadow-lg">
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  // A dialog opened from here gives focus back to the menu button
                  button.current?.focus();
                  item.onSelect();
                }}
                className={cn(
                  "min-h-[40px] w-full px-4 text-left text-sm hover:bg-surface-secondary",
                  item.danger && "text-status-error"
                )}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function DeleteEventDialog({
  event,
  registrations,
  busy,
  onArchive,
  onDelete,
  onClose,
}: {
  event: ClubEvent;
  registrations: number;
  busy: boolean;
  onArchive: () => void;
  onDelete: () => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toLowerCase() === event.title.trim().toLowerCase();
  return (
    <AdminDialog label={`Delete ${event.title}`} onClose={onClose}>
      <div className="flex w-full max-w-lg flex-col gap-4 rounded-md border border-border bg-surface p-6">
        <h2 className="font-display text-lg font-semibold">Delete this event for good?</h2>
        <p className="text-sm text-text-secondary">
          <strong className="text-text-primary">{event.title}</strong>
          {registrations > 0
            ? ` and its ${registrations} ${registrations === 1 ? "registration" : "registrations"} will be erased. `
            : " and everything written on its page will be erased. "}
          This cannot be undone.
        </p>
        {!event.is_archived && (
          <p className="border-l-4 border-border-strong bg-surface-secondary px-4 py-3 text-sm text-text-secondary">
            To take it off the website and keep everything, archive it instead.
          </p>
        )}
        <label className="flex flex-col gap-1 text-sm font-semibold">
          Type the event title to confirm
          <input
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            placeholder={event.title}
            className={inputBaseClass}
          />
        </label>
        <div className="flex flex-wrap justify-end gap-2">
          <Button type="button" variant="ghost" size="sm" onClick={onClose}>
            Cancel
          </Button>
          {!event.is_archived && (
            <Button type="button" variant="secondary" size="sm" disabled={busy} onClick={onArchive}>
              Archive instead
            </Button>
          )}
          <Button
            type="button"
            variant="danger"
            size="sm"
            disabled={busy || !matches}
            onClick={onDelete}
          >
            Delete permanently
          </Button>
        </div>
      </div>
    </AdminDialog>
  );
}

export function AdminEventsManager({
  events,
  registrations,
  busy,
  permissions,
  paymentMode,
  startNew,
  onMutate,
}: {
  events: ClubEvent[];
  registrations: EventRegistration[];
  busy: boolean;
  permissions: {
    create: boolean;
    update: boolean;
    delete: boolean;
    registrations: boolean;
    /** May decide the fee and where the money goes. */
    payment: boolean;
  };
  paymentMode: PaymentMode;
  /** Opens an empty editor straight away (link from the dashboard). */
  startNew: boolean;
  onMutate: EventMutation;
}) {
  const [view, setView] = useState<View>(() =>
    events.some((e) => viewOf(e) === "current") || events.length === 0
      ? "current"
      : (VIEWS.find((v) => events.some((e) => viewOf(e) === v.id))?.id ?? "current")
  );
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<{ initial: EventDraft; event: ClubEvent | null } | null>(
    startNew && permissions.create ? { initial: emptyEventDraft(), event: null } : null
  );
  const [deleting, setDeleting] = useState<ClubEvent | null>(null);

  const q = query.trim().toLowerCase();
  const matching = events.filter(
    (e) => !q || [e.title, e.category, e.venue].some((text) => text?.toLowerCase().includes(q))
  );
  const rows = sortEventsForDisplay(
    matching.filter((e) => viewOf(e) === view).map((e) => withCurrentLifecycle(e))
  );
  const regsFor = (id: string) => registrations.filter((r) => r.event_id === id);

  const update = (event: ClubEvent, payload: Record<string, unknown>, successMessage: string) =>
    void onMutate({ resource: "events", action: "update", id: event.id, payload, successMessage });

  function openEditor(event: ClubEvent) {
    // The list holds the computed stage; the editor needs the stored one
    const stored = events.find((e) => e.id === event.id) ?? event;
    setEditor({ initial: toEventDraft(stored), event: stored });
  }

  function menuFor(event: ClubEvent): MenuItem[] {
    const items: MenuItem[] = [];
    if (permissions.create) {
      items.push({
        label: "Duplicate as a new draft",
        onSelect: () => setEditor({ initial: duplicateEventDraft(event), event: null }),
      });
    }
    if (permissions.update) {
      if (!event.is_archived && !event.is_published) {
        items.push({
          label: "Publish",
          onSelect: () => update(event, { is_published: true }, `Published ${event.title}.`),
        });
      }
      if (event.is_published) {
        if (event.status !== "past" && event.registration_enabled !== false) {
          const closed = event.registration_status === "closed";
          items.push({
            label: closed ? "Open registration" : "Close registration",
            onSelect: () =>
              update(
                event,
                { registration_status: closed ? "open" : "closed" },
                closed ? "Registration is open." : "Registration is closed."
              ),
          });
        }
        items.push(
          {
            label: event.featured ? "Stop featuring" : "Feature on the home page",
            onSelect: () =>
              update(
                event,
                { featured: !event.featured },
                event.featured ? "No longer featured." : `${event.title} is now featured.`
              ),
          },
          {
            label: "Unpublish",
            onSelect: () =>
              update(event, { is_published: false }, `${event.title} is a draft again.`),
          }
        );
      }
      items.push(
        event.is_archived
          ? {
              label: "Restore as a draft",
              onSelect: () =>
                update(event, { is_archived: false }, `${event.title} restored as a draft.`),
            }
          : {
              label: "Archive",
              onSelect: () =>
                update(
                  event,
                  { is_archived: true },
                  `${event.title} archived and removed from the website.`
                ),
            }
      );
    }
    if (permissions.delete) {
      items.push({ label: "Delete…", danger: true, onSelect: () => setDeleting(event) });
    }
    return items;
  }

  return (
    <>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative flex-1 sm:max-w-sm">
          <span className="sr-only">Search events</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by title, type or venue"
            className={cn(inputBaseClass, "pl-10")}
          />
        </label>
        {permissions.create && (
          <Button
            type="button"
            onClick={() => setEditor({ initial: emptyEventDraft(), event: null })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            New event
          </Button>
        )}
      </div>

      <div
        role="group"
        aria-label="Show events"
        className="flex flex-wrap gap-x-6 gap-y-1 border-b border-border"
      >
        {VIEWS.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={view === item.id}
            onClick={() => setView(item.id)}
            className={cn(
              "min-h-[44px] border-b-2 text-sm font-semibold transition-colors",
              view === item.id
                ? "border-accent text-text-primary"
                : "border-transparent text-text-muted hover:text-text-primary"
            )}
          >
            {item.label}{" "}
            <span className="tabular-nums">
              {matching.filter((e) => viewOf(e) === item.id).length}
            </span>
          </button>
        ))}
      </div>

      {rows.length === 0 ? (
        <div className="py-10">
          <p className="font-display text-lg font-semibold">
            {q ? "No event matches your search here" : "Nothing here yet"}
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            {q
              ? "Try another word or look in the other lists."
              : VIEWS.find((v) => v.id === view)!.empty}
          </p>
        </div>
      ) : (
        <ul className="flex flex-col">
          {rows.map((event) => {
            const regs = regsFor(event.id);
            const waiting = regs.filter(
              (r) => r.status === "pending" || r.status === "waitlisted"
            ).length;
            const state = getRegistrationState(event);
            const isScheduled =
              view === "current" && automaticStage(event.publish_at) === "scheduled";
            const needsRecap =
              view === "past" && !event.recap && !(event.gallery && event.gallery.length > 0);
            return (
              <li
                key={event.id}
                className="flex flex-col gap-4 border-b border-border py-4 md:flex-row md:items-center"
              >
                <div className="flex min-w-0 flex-1 items-start gap-4">
                  <div className="h-16 w-20 shrink-0 overflow-hidden rounded border border-border bg-surface-secondary sm:h-20 sm:w-28">
                    {event.cover_image && (
                      <CinematicImage
                        src={event.cover_image}
                        alt=""
                        fill
                        sizes="112px"
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-display text-base font-semibold break-words">
                      {event.title}
                    </h2>
                    <p className="text-sm text-text-secondary">
                      {[event.category, event.event_date_label || "No date yet", event.venue]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
                      {isScheduled && (
                        <Badge variant="accent">Appears {formatIst(event.publish_at!)}</Badge>
                      )}
                      {view === "current" && event.status === "ongoing" && (
                        <Badge variant="accent">Happening now</Badge>
                      )}
                      {view === "current" && (
                        <Badge
                          variant={
                            state === "open" || state === "closing_soon" ? "success" : "neutral"
                          }
                        >
                          {REGISTRATION_LABELS[state]}
                        </Badge>
                      )}
                      {event.featured && view === "current" && <span>Featured</span>}
                      {permissions.registrations && regs.length > 0 && (
                        <Link
                          href={`/admin/registrations?event=${event.id}`}
                          className="font-semibold text-accent-text underline-offset-4 hover:underline"
                        >
                          {regs.length} {regs.length === 1 ? "registration" : "registrations"}
                          {waiting > 0 && `, ${waiting} to review`}
                        </Link>
                      )}
                      {needsRecap && permissions.update && (
                        <span>No photos or recap yet. Add them so people can see how it went.</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!event.is_archived && event.slug && (
                    <a
                      href={`/events/${event.slug}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 px-2 text-sm font-semibold hover:underline"
                    >
                      {event.is_published && !isScheduled ? "View" : "Preview"}
                      <span className="sr-only"> {event.title}</span>
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                  {permissions.update && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditor(event)}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit<span className="sr-only"> {event.title}</span>
                    </Button>
                  )}
                  {menuFor(event).length > 0 && (
                    <ActionMenu
                      label={`More actions for ${event.title}`}
                      items={menuFor(event)}
                      disabled={busy}
                    />
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {editor && (
        <AdminEventEditor
          initial={editor.initial}
          event={editor.event}
          canEditPayment={permissions.payment}
          paymentMode={paymentMode}
          takenSlugs={new Set(events.filter((e) => e.id !== editor.event?.id).map((e) => e.slug))}
          onClose={() => setEditor(null)}
          onSave={async ({ id, payload, expectedUpdatedAt, successMessage }) => {
            const result = await onMutate({
              resource: "events",
              action: id ? "update" : "create",
              id,
              payload,
              expectedUpdatedAt,
              successMessage,
            });
            if (result.ok) {
              const saved = result.data as ClubEvent;
              setView(viewOf(saved));
              // The new event's own address must not count as taken on the next save
              setEditor((prev) => prev && { ...prev, event: saved });
            }
            return result;
          }}
        />
      )}

      {deleting && (
        <DeleteEventDialog
          event={deleting}
          registrations={regsFor(deleting.id).length}
          busy={busy}
          onClose={() => setDeleting(null)}
          onArchive={() => {
            update(deleting, { is_archived: true }, `${deleting.title} archived.`);
            setDeleting(null);
          }}
          onDelete={async () => {
            const result = await onMutate({
              resource: "events",
              action: "delete",
              id: deleting.id,
              successMessage: `Deleted ${deleting.title}.`,
            });
            if (result.ok) setDeleting(null);
          }}
        />
      )}
    </>
  );
}
