import type { ClubEvent } from "@/lib/types/domain";
import { slugify } from "@/lib/utilities/cn";
import { formatEventRange } from "@/lib/utilities/event-time";
import { eventRuleErrors } from "@/lib/validations/event-rules";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import { adminEventDraftSchema, adminEventSchema } from "@/lib/validations/schemas";

type ServerFields = "id" | "registered_count" | "created_at" | "updated_at" | "previous_slugs";

/** An event as the editor holds it: every optional part present, so no field needs a null check. */
export type EventDraft = Required<Omit<ClubEvent, ServerFields>>;

export function emptyEventDraft(): EventDraft {
  return {
    title: "",
    slug: "",
    summary: "",
    description: "",
    category: "Workshop",
    status: "upcoming",
    registration_status: "open",
    event_date_label: "",
    starts_at: null,
    ends_at: null,
    mode: "in_person",
    venue: "",
    venue_address: "",
    meeting_url: "",
    eligibility: "All VIT students (1st to 4th year)",
    capacity: 60,
    cover_image: "",
    cover_alt: "",
    gallery: [],
    registration_enabled: true,
    registration_url: "",
    registration_opens_at: null,
    registration_closes_at: null,
    registration_instructions: "",
    team_enabled: false,
    team_min_size: 2,
    team_max_size: 5,
    team_member_fields: ["full_name", "phone", "roll_number", "year_of_study", "branch"],
    payment_enabled: false,
    payment_amount: null,
    payment_qr: "",
    payment_instructions: "",
    payment_confirms: true,
    whatsapp_url: "",
    custom_fields: [],
    schedule: [],
    requirements: [],
    speakers: [],
    organizers: [],
    partners: [],
    resources: [],
    notice: "",
    certificates: "",
    recap: "",
    highlights: [],
    outcomes: "",
    results: [],
    seo_title: "",
    seo_description: "",
    publish_at: null,
    featured: false,
    is_published: false,
    is_archived: false,
  };
}

/** Fills the gaps of events saved before the newer fields existed. */
export function toEventDraft(event: ClubEvent): EventDraft {
  const base = emptyEventDraft();
  const stored = event as unknown as Record<string, unknown>;
  const draft = Object.fromEntries(
    Object.entries(base).map(([key, fallback]) => {
      const value = stored[key];
      if (value === undefined) return [key, key === "capacity" ? null : fallback];
      return [key, value === null && typeof fallback === "string" ? "" : value];
    })
  ) as EventDraft;
  if (stored.eligibility === undefined) draft.eligibility = "";
  return draft;
}

/** A new draft with the reusable parts of an earlier event: no dates, photos of the day or results. */
export function duplicateEventDraft(event: ClubEvent): EventDraft {
  const source = toEventDraft(event);
  const title = `${source.title} (copy)`.slice(0, 140);
  return {
    ...source,
    title,
    slug: slugify(title),
    status: "upcoming",
    registration_status: "open",
    event_date_label: "",
    starts_at: null,
    ends_at: null,
    registration_opens_at: null,
    registration_closes_at: null,
    registration_url: "",
    // A copied fee or QR code could collect money for the wrong event
    payment_enabled: false,
    payment_amount: null,
    payment_qr: "",
    whatsapp_url: "",
    meeting_url: "",
    publish_at: null,
    gallery: [],
    notice: "",
    recap: "",
    highlights: [],
    outcomes: "",
    results: [],
    featured: false,
    is_published: false,
    is_archived: false,
  };
}

export const automaticDateLabel = (draft: Pick<EventDraft, "starts_at" | "ends_at">) =>
  draft.starts_at ? formatEventRange(draft.starts_at, draft.ends_at) : "";

const isBlankRow = (row: object, ignore: string[]) =>
  Object.entries(row).every(([key, value]) => ignore.includes(key) || !String(value ?? "").trim());

/** What gets saved: rows somebody added but never filled in are dropped. */
export function toEventPayload(draft: EventDraft): EventDraft {
  const filled = <T extends object>(rows: T[], ignore: string[] = []) =>
    rows.filter((row) => !isBlankRow(row, ignore));
  const text = (rows: string[]) => rows.filter((row) => row.trim());
  return {
    ...draft,
    venue: draft.mode === "online" && !draft.venue.trim() ? "Online" : draft.venue,
    schedule: filled(draft.schedule),
    requirements: text(draft.requirements),
    speakers: filled(draft.speakers),
    organizers: filled(draft.organizers),
    partners: filled(draft.partners, ["kind"]),
    resources: filled(draft.resources),
    highlights: text(draft.highlights),
    results: filled(draft.results),
    custom_fields: draft.custom_fields
      .map((f) => ({
        ...f,
        options: f.type === "select" ? (f.options ?? []).map((o) => o.trim()).filter(Boolean) : [],
      }))
      .filter((f) => f.label.trim() || f.options.length > 0),
  };
}

/** The same rules the server applies, so problems show up next to the field before saving. */
export function checkEventDraft(draft: EventDraft, publishing: boolean): Record<string, string> {
  const payload = toEventPayload(draft);
  const schema = publishing ? adminEventSchema : adminEventDraftSchema;
  const errors = fieldErrorsFrom(schema.safeParse(payload).error?.issues ?? []);
  Object.assign(errors, eventRuleErrors({ ...payload, is_published: publishing }));
  if (errors.event_date_label && !draft.starts_at) {
    errors.starts_at = "Add a start time, or write the date as text below.";
    delete errors.event_date_label;
  }
  payload.custom_fields.forEach((field, index) => {
    if (field.type === "select" && !field.options?.length) {
      errors[`custom_fields.${index}.options`] = "Add at least one choice.";
    }
  });
  return errors;
}

/** First free address: "robot-jam", then "robot-jam-2", and so on. */
export function uniqueSlug(slug: string, taken: ReadonlySet<string>): string {
  if (!slug || !taken.has(slug)) return slug;
  let n = 2;
  while (taken.has(`${slug}-${n}`)) n += 1;
  return `${slug}-${n}`;
}
