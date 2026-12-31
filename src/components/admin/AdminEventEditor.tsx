"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ExternalLink,
  Eye,
  Loader2,
  X,
} from "lucide-react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { AdminEventPhotos } from "@/components/admin/AdminEventPhotos";
import { AdminImageInput } from "@/components/admin/AdminImageInput";
import { AdminQuestionsEditor } from "@/components/admin/AdminQuestionsEditor";
import { Field, RemoveButton, RowsEditor, Toggle } from "@/components/admin/EditorFields";
import { EventStory } from "@/components/events/EventStory";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { ClubEvent } from "@/lib/types/domain";
import { cn, slugify } from "@/lib/utilities/cn";
import {
  automaticDateLabel,
  checkEventDraft,
  toEventDraft,
  toEventPayload,
  uniqueSlug,
  type EventDraft,
} from "@/lib/utilities/event-draft";
import {
  REGISTRATION_LABELS,
  automaticStage,
  formatIst,
  fromIstInput,
  getRegistrationState,
  toIstInput,
  withCurrentLifecycle,
} from "@/lib/utilities/event-time";
import { TEAM_MEMBER_FIELDS } from "@/lib/validations/team-registration";

export interface SaveResult {
  ok: boolean;
  data?: unknown;
  error?: string;
  fieldErrors?: Record<string, string>;
}

const SECTIONS = [
  {
    id: "basics",
    label: "Basics",
    fields: ["title", "summary", "description", "category", "featured"],
  },
  {
    id: "when",
    label: "Date and time",
    fields: ["starts_at", "ends_at", "event_date_label", "status"],
  },
  { id: "where", label: "Location", fields: ["mode", "venue", "venue_address", "meeting_url"] },
  { id: "photos", label: "Photos", fields: ["cover_image", "cover_alt", "gallery"] },
  {
    id: "registration",
    label: "Registration",
    fields: ["registration", "capacity", "eligibility", "custom_fields", "team", "payment", "whatsapp"],
  },
  {
    id: "extras",
    label: "Extra details",
    fields: [
      "speakers",
      "organizers",
      "schedule",
      "requirements",
      "partners",
      "resources",
      "certificates",
      "notice",
    ],
  },
  { id: "after", label: "After the event", fields: ["recap", "highlights", "outcomes", "results"] },
  { id: "publish", label: "Search and publishing", fields: ["slug", "seo", "publish_at"] },
] as const;
type SectionId = (typeof SECTIONS)[number]["id"];

const sectionOf = (path: string): SectionId => {
  const key = path.split(".")[0];
  return (
    SECTIONS.find((s) => s.fields.some((f) => key === f || key.startsWith(`${f}_`)))?.id ?? "basics"
  );
};

const CATEGORY_OPTIONS = ["Workshop", "Hackathon", "Open Lab", "Talk", "Build Sprint"].map(
  (value) => ({ value, label: value })
);

const COVER_PRESETS = [
  { label: "Hackathon", path: "/images/event-hackathon.webp" },
  { label: "Campus studio", path: "/images/campus-studio.webp" },
  { label: "Rover build", path: "/images/project-rover.webp" },
  { label: "Hardware bench", path: "/images/macro-hardware.webp" },
];

/** Optional parts stay out of the way until an organiser adds them. */
const EXTRAS = [
  { key: "speakers", label: "Speakers" },
  { key: "organizers", label: "Organisers" },
  { key: "schedule", label: "Schedule" },
  { key: "requirements", label: "What to bring" },
  { key: "partners", label: "Partners and sponsors" },
  { key: "resources", label: "Links and resources" },
  { key: "certificates", label: "Certificates" },
  { key: "notice", label: "Important notice" },
] as const;
type ExtraKey = (typeof EXTRAS)[number]["key"];

const TITLE_ID = "event-editor-title";

function SectionIntro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <h3
        tabIndex={-1}
        data-section-heading
        className="font-display text-xl font-semibold outline-none"
      >
        {title}
      </h3>
      <p className="mt-1 text-sm text-text-secondary">{children}</p>
    </div>
  );
}

interface SettingsProps {
  draft: EventDraft;
  errors: Record<string, string>;
  onChange: (changes: Partial<EventDraft>) => void;
}

function TeamSettings({ draft, errors, onChange }: SettingsProps) {
  const size = (key: "team_min_size" | "team_max_size", label: string) => (
    <Field
      label={label}
      type="number"
      required
      value={draft[key] ? String(draft[key]) : ""}
      error={errors[key]}
      onChange={(value) => onChange({ [key]: Number(value) })}
    />
  );
  return (
    <div className="flex flex-col gap-4 border-t border-border pt-6">
      <Toggle
        label="Students register as a team"
        hint="The team leader signs in and enters every member. This replaces the one-person form."
        checked={draft.team_enabled}
        onChange={(team_enabled) =>
          onChange(team_enabled ? { team_enabled } : { team_enabled, payment_enabled: false })
        }
      />
      {draft.team_enabled && (
        <>
          <div className="grid grid-cols-2 gap-4 sm:max-w-sm">
            {size("team_min_size", "Smallest team")}
            {size("team_max_size", "Largest team")}
          </div>
          <fieldset>
            <legend className="text-sm font-semibold text-text-primary">
              Required for every member
            </legend>
            <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {TEAM_MEMBER_FIELDS.map(({ id, label }) => (
                <label key={id} className="flex min-h-[28px] items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    className="h-5 w-5 shrink-0 accent-accent"
                    checked={id === "full_name" || draft.team_member_fields.includes(id)}
                    disabled={id === "full_name"}
                    onChange={(e) =>
                      onChange({
                        team_member_fields: TEAM_MEMBER_FIELDS.map((f) => f.id).filter((f) =>
                          f === id ? e.target.checked : draft.team_member_fields.includes(f)
                        ),
                      })
                    }
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>
          <Field
            label="WhatsApp group link (optional)"
            hint="Teams see it as soon as they have registered and sent their payment. Nobody else does. In WhatsApp: open the group, then Invite via link."
            value={draft.whatsapp_url}
            error={errors.whatsapp_url}
            onChange={(whatsapp_url) => onChange({ whatsapp_url })}
          />
        </>
      )}
    </div>
  );
}

export type PaymentMode = "off" | "test" | "live";

const PAYMENT_NOTICE: Record<PaymentMode, string | null> = {
  off: "Online payment is not set up on this server, so teams cannot register for events with a fee. Add the Razorpay keys to the hosting settings.",
  test: "Razorpay is in test mode. Teams can finish a registration without paying real money. Add the live keys to the hosting settings before you open registration.",
  live: null,
};

function PaymentSettings({
  draft,
  errors,
  canEdit,
  onChange,
  mode,
}: SettingsProps & { canEdit: boolean; mode: PaymentMode }) {
  return (
    <fieldset disabled={!canEdit} className="flex flex-col gap-4 border-t border-border pt-6">
      <legend className="sr-only">Payment</legend>
      {!canEdit && (
        <p className="text-sm text-text-secondary">
          Only an administrator can change the payment settings.
        </p>
      )}
      <Toggle
        label="Collect a registration fee"
        hint="Teams pay online with Razorpay as the last step of the registration. The money goes to the club's Razorpay account."
        checked={draft.payment_enabled}
        onChange={(payment_enabled) => onChange({ payment_enabled })}
      />
      {draft.payment_enabled && (
        <>
          {PAYMENT_NOTICE[mode] && (
            <p
              data-testid="payment-mode"
              className="border-l-4 border-signal bg-warning-container px-4 py-3 text-sm text-on-warning-container"
            >
              {PAYMENT_NOTICE[mode]}
            </p>
          )}
          <Field
            className="sm:max-w-[180px]"
            label="Fee per team (₹)"
            type="number"
            required
            value={draft.payment_amount ? String(draft.payment_amount) : ""}
            error={errors.payment_amount}
            onChange={(value) => onChange({ payment_amount: value ? Number(value) : null })}
          />
          <Field
            label="Payment instructions (optional)"
            rows={3}
            maxLength={1000}
            hint="Shown next to the fee, for example what it covers."
            value={draft.payment_instructions}
            error={errors.payment_instructions}
            onChange={(payment_instructions) => onChange({ payment_instructions })}
          />
          <Toggle
            label="Confirm the team as soon as it has paid"
            hint="The team gets its number and QR pass at once. Turn off to confirm each team yourself."
            checked={draft.payment_confirms}
            onChange={(payment_confirms) => onChange({ payment_confirms })}
          />
        </>
      )}
    </fieldset>
  );
}

function draftAsEvent(draft: EventDraft, saved: ClubEvent | null): ClubEvent {
  const payload = toEventPayload(draft);
  const now = new Date().toISOString();
  return withCurrentLifecycle({
    id: saved?.id ?? "preview",
    registered_count: saved?.registered_count ?? 0,
    created_at: saved?.created_at ?? now,
    updated_at: now,
    ...payload,
    title: payload.title || "Untitled event",
    event_date_label:
      payload.event_date_label || automaticDateLabel(draft) || "Date to be announced",
    venue: payload.venue || "Venue to be announced",
  });
}

export function AdminEventEditor({
  initial,
  event: initialEvent,
  canEditPayment,
  paymentMode,
  takenSlugs,
  onSave,
  onClose,
}: {
  initial: EventDraft;
  /** The stored event, or null for a new one. */
  event: ClubEvent | null;
  canEditPayment: boolean;
  paymentMode: PaymentMode;
  takenSlugs: ReadonlySet<string>;
  onSave: (args: {
    id?: string;
    payload: Partial<EventDraft>;
    expectedUpdatedAt?: string;
    successMessage: string;
  }) => Promise<SaveResult>;
  onClose: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [event, setEvent] = useState(initialEvent);
  const [section, setSection] = useState<SectionId>("basics");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState<"draft" | "publish" | "unpublish" | null>(null);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [uploads, setUploads] = useState(0);
  const [previewing, setPreviewing] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [slugEdited, setSlugEdited] = useState(Boolean(initialEvent));
  const [customDate, setCustomDate] = useState(
    Boolean(initial.event_date_label) && initial.event_date_label !== automaticDateLabel(initial)
  );
  const [openExtras, setOpenExtras] = useState<ExtraKey[]>(() =>
    EXTRAS.filter(({ key }) => initial[key].length > 0).map(({ key }) => key)
  );
  const body = useRef<HTMLDivElement>(null);

  const dirty = JSON.stringify(draft) !== JSON.stringify(baseline);
  const isLive = Boolean(event?.is_published);
  const scheduled = automaticStage(draft.publish_at) === "scheduled";
  const sectionIndex = SECTIONS.findIndex((s) => s.id === section);
  const asEvent = draftAsEvent(draft, event);

  const patch = (changes: Partial<EventDraft>) => {
    setDraft((prev) => ({ ...prev, ...changes }));
    setErrors((prev) =>
      Object.fromEntries(Object.entries(prev).filter(([path]) => !(path.split(".")[0] in changes)))
    );
  };
  const text = (key: keyof EventDraft) => ({
    value: String(draft[key] ?? ""),
    error: errors[key],
    onChange: (value: string) => patch({ [key]: value }),
  });
  const time = (
    key: "starts_at" | "ends_at" | "registration_opens_at" | "registration_closes_at" | "publish_at"
  ) => ({
    type: "datetime-local" as const,
    value: toIstInput(draft[key]),
    error: errors[key],
    onChange: (value: string) => patch({ [key]: fromIstInput(value) }),
  });
  const trackUpload = (busy: boolean) => setUploads((n) => n + (busy ? 1 : -1));

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function goTo(next: SectionId) {
    setSection(next);
    requestAnimationFrame(() => {
      if (body.current) body.current.scrollTop = 0;
      body.current?.querySelector<HTMLElement>("[data-section-heading]")?.focus();
    });
  }

  function showErrors(found: Record<string, string>, message: string) {
    setErrors(found);
    setFormError(message);
    const first = SECTIONS.find((s) => Object.keys(found).some((path) => sectionOf(path) === s.id));
    if (!first) return;
    setSection(first.id);
    requestAnimationFrame(() =>
      body.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
    );
  }

  async function save(action: "draft" | "publish" | "unpublish") {
    if (saving) return;
    if (uploads > 0) {
      setFormError("Photos are still uploading. Save again when they are done.");
      return;
    }
    const publishing = action === "publish" || (action === "draft" && isLive);
    const candidate: EventDraft = {
      ...draft,
      event_date_label:
        draft.starts_at && !customDate ? automaticDateLabel(draft) : draft.event_date_label,
      is_published: action === "publish" ? true : action === "unpublish" ? false : isLive,
    };
    if (!slugEdited) candidate.slug = uniqueSlug(slugify(candidate.title), takenSlugs);

    const found = checkEventDraft(candidate, publishing);
    if (candidate.slug && candidate.slug !== event?.slug && takenSlugs.has(candidate.slug)) {
      found.slug = "Another event already uses this web address.";
    }
    const count = Object.keys(found).length;
    if (count > 0) {
      showErrors(
        found,
        publishing
          ? `${count === 1 ? "One thing needs" : `${count} things need`} attention before visitors can see this.`
          : "Check the marked fields, then save again."
      );
      return;
    }

    const payload = toEventPayload(candidate);
    const before = event ? toEventPayload(toEventDraft(event)) : null;
    // Only what changed is sent, so a colleague's edit to another field is not undone
    const changes = Object.fromEntries(
      Object.entries(payload).filter(
        ([key, value]) =>
          key !== "is_archived" &&
          (!before || JSON.stringify(value) !== JSON.stringify(before[key as keyof EventDraft]))
      )
    ) as Partial<EventDraft>;

    setSaving(action);
    setFormError(null);
    setErrors({});
    const result =
      event && Object.keys(changes).length === 0
        ? { ok: true, data: event }
        : await onSave({
            id: event?.id,
            payload: changes,
            expectedUpdatedAt: event?.updated_at,
            successMessage:
              action === "publish"
                ? scheduled
                  ? `Scheduled for ${formatIst(candidate.publish_at!)}.`
                  : "Published the event."
                : action === "unpublish"
                  ? "Taken off the website and kept as a draft."
                  : isLive
                    ? "Changes saved."
                    : "Saved the event as a draft.",
          });
    setSaving(null);
    if (!result.ok) {
      showErrors(result.fieldErrors ?? {}, result.error ?? "The event could not be saved.");
      return;
    }
    const stored = result.data as ClubEvent;
    const next = toEventDraft(stored);
    setEvent(stored);
    // Keep anything typed while the save was on its way
    setDraft((prev) => (prev === draft ? next : prev));
    setBaseline(next);
    setSlugEdited(true);
    setSavedAt(new Date().toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" }));
  }

  const requestClose = () => (dirty || uploads > 0 ? setConfirmDiscard(true) : onClose());

  const statusText = saving
    ? "Saving"
    : uploads > 0
      ? "Uploading photos"
      : dirty
        ? isLive
          ? "Unsaved changes. Visitors still see the last saved version."
          : "Unsaved changes"
        : savedAt
          ? `All changes saved at ${savedAt}`
          : event
            ? "All changes saved"
            : "Not saved yet";

  const extraBlocks: Record<ExtraKey, React.ReactNode> = {
    speakers: (
      <RowsEditor
        rows={draft.speakers}
        onChange={(speakers) => patch({ speakers })}
        itemName="Speaker"
        addLabel="Add a speaker"
        blank={() => ({ name: "", role: "", bio: "", photo_url: "", link_url: "" })}
      >
        {(row, update, i) => (
          <>
            <Field
              label="Name"
              required
              value={row.name}
              error={errors[`speakers.${i}.name`]}
              onChange={(name) => update({ name })}
            />
            <Field
              label="Role or organisation"
              value={row.role}
              onChange={(role) => update({ role })}
            />
            <Field
              className="sm:col-span-2"
              label="Short bio"
              rows={2}
              maxLength={600}
              value={row.bio}
              onChange={(bio) => update({ bio })}
            />
            <Field
              className="sm:col-span-2"
              label="Profile link"
              type="url"
              placeholder="https://…"
              value={row.link_url}
              error={errors[`speakers.${i}.link_url`]}
              onChange={(link_url) => update({ link_url })}
            />
            <div className="sm:col-span-2">
              <AdminImageInput
                label={`Photo of speaker ${i + 1}`}
                folder="events"
                value={row.photo_url}
                error={errors[`speakers.${i}.photo_url`]}
                onChange={(photo_url) =>
                  setDraft((prev) => ({
                    ...prev,
                    speakers: prev.speakers.map((s, j) => (j === i ? { ...s, photo_url } : s)),
                  }))
                }
                onBusyChange={trackUpload}
              />
            </div>
          </>
        )}
      </RowsEditor>
    ),
    organizers: (
      <RowsEditor
        rows={draft.organizers}
        onChange={(organizers) => patch({ organizers })}
        itemName="Organiser"
        addLabel="Add an organiser"
        blank={() => ({ name: "", role: "" })}
      >
        {(row, update, i) => (
          <>
            <Field
              label="Name"
              required
              value={row.name}
              error={errors[`organizers.${i}.name`]}
              onChange={(name) => update({ name })}
            />
            <Field label="Role" value={row.role} onChange={(role) => update({ role })} />
          </>
        )}
      </RowsEditor>
    ),
    schedule: (
      <RowsEditor
        rows={draft.schedule}
        onChange={(schedule) => patch({ schedule })}
        itemName="Session"
        addLabel="Add a session"
        blank={() => ({ time: "", title: "", detail: "" })}
      >
        {(row, update, i) => (
          <>
            <Field
              label="Time"
              required
              placeholder="10:00 am"
              value={row.time}
              error={errors[`schedule.${i}.time`]}
              onChange={(value) => update({ time: value })}
            />
            <Field
              label="Session"
              required
              value={row.title}
              error={errors[`schedule.${i}.title`]}
              onChange={(title) => update({ title })}
            />
            <Field
              className="sm:col-span-2"
              label="Details"
              maxLength={300}
              value={row.detail}
              onChange={(detail) => update({ detail })}
            />
          </>
        )}
      </RowsEditor>
    ),
    requirements: (
      <Field
        label="Things to bring"
        rows={4}
        hint="One per line. Shown until the event is over."
        value={draft.requirements.join("\n")}
        error={errors.requirements}
        onChange={(value) => patch({ requirements: value.split("\n") })}
      />
    ),
    partners: (
      <RowsEditor
        rows={draft.partners}
        onChange={(partners) => patch({ partners })}
        itemName="Partner"
        addLabel="Add a partner or sponsor"
        blank={() => ({ name: "", kind: "Partner" as const, link_url: "" })}
      >
        {(row, update, i) => (
          <>
            <Field
              label="Name"
              required
              value={row.name}
              error={errors[`partners.${i}.name`]}
              onChange={(name) => update({ name })}
            />
            <Field
              label="Kind"
              value={row.kind}
              options={[
                { value: "Partner", label: "Partner" },
                { value: "Sponsor", label: "Sponsor" },
              ]}
              onChange={(kind) => update({ kind: kind as "Partner" | "Sponsor" })}
            />
            <Field
              className="sm:col-span-2"
              label="Website"
              type="url"
              placeholder="https://…"
              value={row.link_url}
              error={errors[`partners.${i}.link_url`]}
              onChange={(link_url) => update({ link_url })}
            />
          </>
        )}
      </RowsEditor>
    ),
    resources: (
      <RowsEditor
        rows={draft.resources}
        onChange={(resources) => patch({ resources })}
        itemName="Link"
        addLabel="Add a link"
        blank={() => ({ label: "", url: "", note: "" })}
      >
        {(row, update, i) => (
          <>
            <Field
              label="Text to show"
              required
              placeholder="Slides from the session"
              value={row.label}
              error={errors[`resources.${i}.label`]}
              onChange={(label) => update({ label })}
            />
            <Field
              label="Link"
              required
              type="url"
              placeholder="https://…"
              value={row.url}
              error={errors[`resources.${i}.url`]}
              onChange={(url) => update({ url })}
            />
            <Field
              className="sm:col-span-2"
              label="Note"
              maxLength={200}
              value={row.note}
              onChange={(note) => update({ note })}
            />
          </>
        )}
      </RowsEditor>
    ),
    certificates: (
      <Field
        label="Certificate details"
        rows={2}
        maxLength={400}
        hint="Who gets one, and how it is handed out."
        {...text("certificates")}
      />
    ),
    notice: (
      <Field
        label="Notice"
        rows={2}
        maxLength={400}
        hint="Highlighted at the top of the event page, for example a change of room."
        {...text("notice")}
      />
    ),
  };

  return (
    <AdminDialog label={event ? "Edit event" : "New event"} onClose={requestClose} flush>
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          void save("draft");
        }}
        className="flex h-full w-full flex-col bg-surface"
      >
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-border px-4 py-3 sm:px-6">
          <div className="min-w-0">
            <h2 id={TITLE_ID} className="truncate font-display text-lg font-semibold">
              {draft.title || (event ? "Edit event" : "New event")}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
              <Badge variant={isLive ? "success" : "neutral"}>
                {isLive
                  ? automaticStage(event?.publish_at) === "scheduled"
                    ? "Scheduled"
                    : "On the website"
                  : event?.is_archived
                    ? "Archived"
                    : "Draft"}
              </Badge>
              <p
                role="status"
                className={cn("text-sm", dirty ? "text-status-warning" : "text-text-muted")}
              >
                {statusText}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={requestClose}
            aria-label="Close editor"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded border border-border hover:bg-surface-secondary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          <nav
            aria-label="Event sections"
            className="shrink-0 border-b border-border bg-surface-secondary md:w-60 md:overflow-y-auto md:border-r md:border-b-0"
          >
            <label className="block p-3 md:hidden">
              <span className="sr-only">Go to section</span>
              <select
                value={section}
                onChange={(e) => goTo(e.target.value as SectionId)}
                className="min-h-[44px] w-full rounded border border-border bg-surface px-3 text-sm font-semibold"
              >
                {SECTIONS.map((s, i) => (
                  <option key={s.id} value={s.id}>
                    {i + 1} of {SECTIONS.length}: {s.label}
                    {Object.keys(errors).some((path) => sectionOf(path) === s.id)
                      ? " (needs attention)"
                      : ""}
                  </option>
                ))}
              </select>
            </label>
            <ol className="hidden flex-col gap-1 p-3 md:flex">
              {SECTIONS.map((s) => {
                const hasError = Object.keys(errors).some((path) => sectionOf(path) === s.id);
                return (
                  <li key={s.id}>
                    <button
                      type="button"
                      aria-current={section === s.id ? "step" : undefined}
                      onClick={() => goTo(s.id)}
                      className={cn(
                        "flex min-h-[40px] w-full items-center justify-between gap-2 rounded px-3 text-left text-sm font-semibold transition-colors",
                        section === s.id
                          ? "bg-accent text-on-accent"
                          : "text-text-secondary hover:bg-surface hover:text-text-primary"
                      )}
                    >
                      {s.label}
                      {hasError && (
                        <>
                          <AlertCircle
                            className={cn("h-4 w-4", section !== s.id && "text-status-error")}
                            aria-hidden="true"
                          />
                          <span className="sr-only">needs attention</span>
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div ref={body} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-6 sm:px-8 sm:py-8">
              {section === "basics" && (
                <>
                  <SectionIntro title="Basics">
                    What the event is. You can save a draft with only a title and finish the rest
                    later.
                  </SectionIntro>
                  <Field label="Event title" required maxLength={140} {...text("title")} />
                  <Field
                    label="Short summary"
                    required
                    maxLength={300}
                    rows={2}
                    hint="One or two sentences for the event card."
                    {...text("summary")}
                  />
                  <Field
                    label="Full description"
                    required
                    maxLength={5000}
                    rows={8}
                    hint="What people will do and learn. Leave a blank line between paragraphs."
                    {...text("description")}
                  />
                  <Field
                    className="sm:max-w-xs"
                    label="Type of event"
                    options={CATEGORY_OPTIONS}
                    {...text("category")}
                  />
                  <Toggle
                    label="Feature this event"
                    hint="Shown on the home page and first in the event list while it is still to come."
                    checked={draft.featured}
                    onChange={(featured) => patch({ featured })}
                  />
                </>
              )}

              {section === "when" && (
                <>
                  <SectionIntro title="Date and time">
                    All times are Indian Standard Time. An event moves to Past events by itself when
                    it ends, and keeps all its details.
                  </SectionIntro>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Starts" required={!customDate} {...time("starts_at")} />
                    <Field
                      label="Ends"
                      hint="Can be on a later day. Without it, three hours are assumed."
                      {...time("ends_at")}
                    />
                  </div>
                  <Toggle
                    label="Write the date myself"
                    hint={
                      draft.starts_at && !customDate
                        ? `Visitors see: ${automaticDateLabel(draft)}`
                        : "For dates that are not fixed yet, such as “Early March”."
                    }
                    checked={customDate}
                    onChange={setCustomDate}
                  />
                  {customDate && (
                    <Field
                      label="Date shown to visitors"
                      required
                      maxLength={100}
                      {...text("event_date_label")}
                    />
                  )}
                  {draft.starts_at ? (
                    <Toggle
                      label="Mark as finished early"
                      hint="Moves the event to Past events now, whatever its end time."
                      checked={draft.status === "past"}
                      onChange={(done) => patch({ status: done ? "past" : "upcoming" })}
                    />
                  ) : (
                    <Field
                      className="sm:max-w-xs"
                      label="Stage"
                      hint="Set by hand because there is no start time."
                      options={[
                        { value: "upcoming", label: "Upcoming" },
                        { value: "ongoing", label: "Happening now" },
                        { value: "past", label: "Past" },
                      ]}
                      {...text("status")}
                    />
                  )}
                </>
              )}

              {section === "where" && (
                <>
                  <SectionIntro title="Location">
                    Where people should go, or how they join.
                  </SectionIntro>
                  <Field
                    className="sm:max-w-xs"
                    label="How it takes place"
                    options={[
                      { value: "in_person", label: "In person" },
                      { value: "online", label: "Online" },
                      { value: "hybrid", label: "In person and online" },
                    ]}
                    {...text("mode")}
                  />
                  {draft.mode !== "online" && (
                    <>
                      <Field
                        label="Venue"
                        required
                        maxLength={120}
                        placeholder="Robotics lab, Block C"
                        {...text("venue")}
                      />
                      <Field
                        label="Address or directions"
                        rows={2}
                        maxLength={300}
                        {...text("venue_address")}
                      />
                    </>
                  )}
                  {draft.mode !== "in_person" && (
                    <Field
                      label="Meeting or streaming link"
                      type="url"
                      placeholder="https://…"
                      hint={
                        draft.registration_enabled
                          ? "Only shown to people whose registration you have confirmed."
                          : "Shown to everyone, because this event has no registration."
                      }
                      {...text("meeting_url")}
                    />
                  )}
                </>
              )}

              {/* Stays mounted so that running uploads keep their progress on other sections */}
              <div className={cn("flex flex-col gap-6", section !== "photos" && "hidden")}>
                <SectionIntro title="Photos">
                  The cover appears on cards and at the top of the page. Add photos of the event
                  here once it has happened.
                </SectionIntro>
                <AdminImageInput
                  label="Cover photo"
                  large
                  required
                  folder="events"
                  value={draft.cover_image}
                  error={errors.cover_image}
                  onChange={(cover_image) => patch({ cover_image })}
                  onBusyChange={trackUpload}
                  presets={COVER_PRESETS}
                />
                <Field
                  label="Cover description for screen readers"
                  maxLength={200}
                  placeholder="What the photo shows"
                  {...text("cover_alt")}
                />
                <h4 className="border-t border-border pt-6 font-display text-lg font-semibold">
                  Event photos
                </h4>
                {errors.gallery && (
                  <p role="alert" className="text-sm text-status-error">
                    {errors.gallery}
                  </p>
                )}
                <AdminEventPhotos
                  photos={draft.gallery}
                  onUpdate={(update) =>
                    setDraft((prev) => ({ ...prev, gallery: update(prev.gallery) }))
                  }
                  coverUrl={draft.cover_image}
                  onUseAsCover={(photo) => patch({ cover_image: photo.url, cover_alt: photo.alt })}
                  onBusyChange={trackUpload}
                />
              </div>

              {section === "registration" && (
                <>
                  <SectionIntro title="Registration">
                    Students sign in with their college account, so you always know who registered.
                  </SectionIntro>
                  <Toggle
                    label="People need to register"
                    hint="Turn off for open events where anyone can walk in."
                    checked={draft.registration_enabled}
                    onChange={(registration_enabled) => patch({ registration_enabled })}
                  />
                  {draft.registration_enabled && (
                    <>
                      <Field
                        className="sm:max-w-xs"
                        label="Registration status"
                        hint={`Visitors currently see: ${REGISTRATION_LABELS[getRegistrationState(asEvent)]}`}
                        options={[
                          { value: "open", label: "Open" },
                          { value: "closing_soon", label: "Closing soon" },
                          { value: "full", label: "Full" },
                          { value: "closed", label: "Closed" },
                        ]}
                        {...text("registration_status")}
                      />
                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <Field
                          label="Opens (optional)"
                          hint="Leave empty to open right away."
                          {...time("registration_opens_at")}
                        />
                        <Field
                          label="Closes (optional)"
                          hint="Otherwise it closes when the event ends."
                          {...time("registration_closes_at")}
                        />
                      </div>
                      <Toggle
                        label={
                          draft.team_enabled ? "Limit the number of teams" : "Limit the number of seats"
                        }
                        hint={
                          draft.team_enabled
                            ? "Registration stops once this many teams have submitted or are confirmed."
                            : "Once all seats are confirmed, new registrations go on a waiting list."
                        }
                        checked={draft.capacity !== null}
                        onChange={(limited) => patch({ capacity: limited ? 60 : null })}
                      />
                      {draft.capacity !== null && (
                        <Field
                          className="sm:max-w-[180px]"
                          label={draft.team_enabled ? "Teams" : "Seats"}
                          type="number"
                          required
                          value={draft.capacity ? String(draft.capacity) : ""}
                          error={errors.capacity}
                          onChange={(value) => patch({ capacity: Number(value) })}
                        />
                      )}
                    </>
                  )}
                  <Field label="Who can join" required maxLength={140} {...text("eligibility")} />
                  <Field
                    label="Instructions (optional)"
                    rows={3}
                    maxLength={1000}
                    hint="Shown next to the registration form."
                    {...text("registration_instructions")}
                  />
                  {draft.registration_enabled && (
                    <>
                      <Field
                        label="Register on another website (optional)"
                        type="url"
                        placeholder="https://…"
                        hint="Replaces the built-in form with a button to this page."
                        {...text("registration_url")}
                      />
                      {!draft.registration_url && (
                        <TeamSettings draft={draft} errors={errors} onChange={patch} />
                      )}
                      {!draft.registration_url && draft.team_enabled && (
                        <PaymentSettings
                          draft={draft}
                          errors={errors}
                          canEdit={canEditPayment}
                          onChange={patch}
                          mode={paymentMode}
                        />
                      )}
                      {!draft.registration_url && (
                        <div className="flex flex-col gap-3 border-t border-border pt-6">
                          <div>
                            <h4 className="font-display text-lg font-semibold">Extra questions</h4>
                            <p className="text-sm text-text-secondary">
                              {draft.team_enabled
                                ? "Asked once per team, next to the team name."
                                : "Name, email, roll number, phone, team and notes are always on the form."}
                            </p>
                          </div>
                          <AdminQuestionsEditor
                            questions={draft.custom_fields}
                            errors={errors}
                            onChange={(custom_fields) => patch({ custom_fields })}
                          />
                        </div>
                      )}
                    </>
                  )}
                </>
              )}

              {section === "extras" && (
                <>
                  <SectionIntro title="Extra details">
                    All optional. Only the parts you fill in appear on the page.
                  </SectionIntro>
                  {EXTRAS.filter(({ key }) => !openExtras.includes(key)).length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {EXTRAS.filter(({ key }) => !openExtras.includes(key)).map(
                        ({ key, label }) => (
                          <Button
                            key={key}
                            type="button"
                            variant="secondary"
                            size="sm"
                            onClick={() => setOpenExtras((prev) => [...prev, key])}
                          >
                            Add {label.toLowerCase()}
                          </Button>
                        )
                      )}
                    </div>
                  )}
                  {EXTRAS.filter(({ key }) => openExtras.includes(key)).map(({ key, label }) => (
                    <section
                      key={key}
                      aria-label={label}
                      className="flex flex-col gap-3 border-t border-border pt-5"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <h4 className="font-display text-lg font-semibold">{label}</h4>
                        <RemoveButton
                          label={label}
                          needsConfirm={draft[key].length > 0}
                          onRemove={() => {
                            patch({ [key]: typeof draft[key] === "string" ? "" : [] });
                            setOpenExtras((prev) => prev.filter((k) => k !== key));
                          }}
                        />
                      </div>
                      {extraBlocks[key]}
                    </section>
                  ))}
                </>
              )}

              {section === "after" && (
                <>
                  <SectionIntro title="After the event">
                    Turn the page into a record of what happened. Visitors see this under Past
                    events, with the photos you add in Photos.
                  </SectionIntro>
                  {asEvent.status !== "past" && (
                    <p className="border-l-4 border-border-strong bg-surface-secondary px-4 py-3 text-sm text-text-secondary">
                      This event is not over yet. The recap appears once it is; highlights, outcomes
                      and results show as soon as you save them.
                    </p>
                  )}
                  <Field
                    label="How it went"
                    rows={8}
                    maxLength={8000}
                    hint="Leave a blank line between paragraphs."
                    {...text("recap")}
                  />
                  <Field
                    label="Highlights"
                    rows={4}
                    hint="One per line."
                    value={draft.highlights.join("\n")}
                    error={
                      errors.highlights ??
                      Object.entries(errors).find(([k]) => k.startsWith("highlights."))?.[1]
                    }
                    onChange={(value) => patch({ highlights: value.split("\n") })}
                  />
                  <Field
                    label="Outcomes and achievements"
                    rows={4}
                    maxLength={4000}
                    {...text("outcomes")}
                  />
                  <div className="flex flex-col gap-3 border-t border-border pt-5">
                    <h4 className="font-display text-lg font-semibold">Results</h4>
                    <RowsEditor
                      rows={draft.results}
                      onChange={(results) => patch({ results })}
                      itemName="Result"
                      addLabel="Add a result"
                      blank={() => ({ position: "", name: "", detail: "" })}
                    >
                      {(row, update, i) => (
                        <>
                          <Field
                            label="Place or award"
                            required
                            placeholder="1st place"
                            value={row.position}
                            error={errors[`results.${i}.position`]}
                            onChange={(position) => update({ position })}
                          />
                          <Field
                            label="Person or team"
                            required
                            value={row.name}
                            error={errors[`results.${i}.name`]}
                            onChange={(name) => update({ name })}
                          />
                          <Field
                            className="sm:col-span-2"
                            label="What they built"
                            maxLength={300}
                            value={row.detail}
                            onChange={(detail) => update({ detail })}
                          />
                        </>
                      )}
                    </RowsEditor>
                  </div>
                </>
              )}

              {section === "publish" && (
                <>
                  <SectionIntro title="Search and publishing">
                    How the page appears in Google and when visitors can see it.
                  </SectionIntro>
                  <Field
                    label="Web address"
                    required
                    maxLength={120}
                    value={slugEdited ? draft.slug : uniqueSlug(slugify(draft.title), takenSlugs)}
                    error={errors.slug}
                    hint={
                      event && draft.slug !== event.slug
                        ? "Links to the old address will lead here."
                        : `buildclub …/events/${slugEdited ? draft.slug : uniqueSlug(slugify(draft.title), takenSlugs)}`
                    }
                    onChange={(value) => {
                      setSlugEdited(true);
                      patch({ slug: slugify(value) });
                    }}
                  />
                  <Field
                    label="Search title (optional)"
                    maxLength={70}
                    placeholder={draft.title}
                    hint="The event title is used if this is empty."
                    {...text("seo_title")}
                  />
                  <Field
                    label="Search description (optional)"
                    rows={2}
                    maxLength={170}
                    placeholder={draft.summary}
                    hint="The short summary is used if this is empty."
                    {...text("seo_description")}
                  />
                  <Field
                    className="sm:max-w-xs"
                    label="Publish later (optional)"
                    hint={
                      scheduled
                        ? "Choose Schedule below. The page appears at this time."
                        : "Leave empty to publish right away."
                    }
                    {...time("publish_at")}
                  />
                  {isLive && (
                    <div className="flex flex-col items-start gap-2 border-t border-border pt-5">
                      <h4 className="font-display text-lg font-semibold">Take off the website</h4>
                      <p className="text-sm text-text-secondary">
                        Nothing is lost: the event, its photos and its registrations stay here as a
                        draft.
                      </p>
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        disabled={saving !== null}
                        onClick={() => void save("unpublish")}
                      >
                        Unpublish
                      </Button>
                    </div>
                  )}
                </>
              )}

              <div className="flex justify-between gap-3 border-t border-border pt-5">
                {sectionIndex > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => goTo(SECTIONS[sectionIndex - 1].id)}
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    {SECTIONS[sectionIndex - 1].label}
                  </Button>
                ) : (
                  <span />
                )}
                {sectionIndex < SECTIONS.length - 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => goTo(SECTIONS[sectionIndex + 1].id)}
                  >
                    {SECTIONS[sectionIndex + 1].label}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <footer className="flex shrink-0 flex-col gap-3 border-t border-border bg-surface-secondary px-4 py-3 sm:px-6">
          {formError && (
            <p
              role="alert"
              className="flex items-start gap-2 text-sm font-semibold text-status-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {formError}
            </p>
          )}
          {confirmDiscard ? (
            <div role="alert" className="flex flex-wrap items-center gap-3 text-sm">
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
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                onClick={() => setPreviewing(true)}
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Preview
              </Button>
              <div className="flex flex-wrap items-center gap-2">
                {isLive && !dirty && event && (
                  <a
                    href={`/events/${event.slug}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-[36px] items-center gap-1.5 px-2 text-sm font-semibold hover:underline"
                  >
                    View page <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  </a>
                )}
                <Button
                  type="submit"
                  variant={isLive ? "primary" : "secondary"}
                  size="sm"
                  disabled={saving !== null || (Boolean(event) && !dirty)}
                >
                  {saving === "draft" ? (
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  ) : event && !dirty ? (
                    <Check className="h-4 w-4" aria-hidden="true" />
                  ) : null}
                  {event && !dirty ? "Saved" : isLive ? "Save changes" : "Save draft"}
                </Button>
                {!isLive && (
                  <Button
                    type="button"
                    size="sm"
                    disabled={saving !== null}
                    onClick={() => void save("publish")}
                  >
                    {saving === "publish" && (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    )}
                    {scheduled ? "Schedule" : "Publish"}
                  </Button>
                )}
              </div>
            </div>
          )}
        </footer>
      </form>

      {previewing && (
        <AdminDialog label="Event preview" onClose={() => setPreviewing(false)} flush>
          <div className="flex h-full w-full flex-col bg-surface">
            <div className="flex shrink-0 items-center justify-between gap-4 border-b border-border bg-accent px-4 py-2 text-on-accent">
              <p className="text-sm font-semibold">
                Preview with your latest changes. Nothing here is published.
              </p>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setPreviewing(false)}
              >
                Back to editing
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <EventStory
                preview
                event={asEvent}
                registration={
                  asEvent.status === "past" ? undefined : (
                    <>
                      <h2 className="font-headline text-headline-sm">
                        {draft.registration_enabled ? "Register" : "No registration needed"}
                      </h2>
                      <p className="text-sm text-text-secondary">
                        {draft.registration_instructions ||
                          (draft.registration_enabled
                            ? "The registration form appears here."
                            : "Come along on the day.")}
                      </p>
                    </>
                  )
                }
              />
            </div>
          </div>
        </AdminDialog>
      )}
    </AdminDialog>
  );
}
