import type { ClubEvent } from "@/lib/types/domain";

const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000;
const CLOSING_SOON_MS = 48 * 60 * 60 * 1000;
const TIME_ZONE = "Asia/Kolkata";

const parse = (iso: string | null | undefined) => (iso ? Date.parse(iso) : NaN);

/** Dated events move from upcoming to ongoing to past by themselves; undated ones keep the CMS value. */
export function withCurrentLifecycle(event: ClubEvent, now = Date.now()): ClubEvent {
  const start = parse(event.starts_at);
  if (Number.isNaN(start) || event.status === "past") return event;
  const parsedEnd = parse(event.ends_at);
  const end = Number.isNaN(parsedEnd) ? start + DEFAULT_DURATION_MS : parsedEnd;
  const status = now >= end ? "past" : now >= start ? "ongoing" : "upcoming";
  return { ...event, status };
}

/** Current and upcoming first (soonest first), then past events (most recent first). */
export function sortEventsForDisplay(events: ClubEvent[]): ClubEvent[] {
  return [...events].sort((a, b) => {
    const aPast = a.status === "past";
    const bPast = b.status === "past";
    if (aPast !== bPast) return aPast ? 1 : -1;
    // Featuring lifts an upcoming event; the archive always reads in date order
    if (!aPast && a.featured !== b.featured) return a.featured ? -1 : 1;
    const at = parse(a.starts_at);
    const bt = parse(b.starts_at);
    if (Number.isNaN(at) || Number.isNaN(bt)) {
      if (Number.isNaN(at) !== Number.isNaN(bt)) return Number.isNaN(at) ? 1 : -1;
      return b.created_at.localeCompare(a.created_at);
    }
    return aPast ? bt - at : at - bt;
  });
}

export type RegistrationState = "off" | "not_open" | "open" | "closing_soon" | "full" | "closed";

/** What a visitor can do right now, from the CMS status, the registration dates and the lifecycle. */
export function getRegistrationState(event: ClubEvent, now = Date.now()): RegistrationState {
  if (event.registration_enabled === false) return "off";
  if (withCurrentLifecycle(event, now).status === "past") return "closed";
  // Announced before the fee and QR code are known: registration is still to come, not over
  if (event.payment_enabled && !(event.payment_amount && event.payment_qr)) return "not_open";
  if (event.registration_status === "closed" || event.registration_status === "full") {
    return event.registration_status;
  }
  const closes = parse(event.registration_closes_at);
  if (now >= closes) return "closed";
  if (now < parse(event.registration_opens_at)) return "not_open";
  if (closes - now <= CLOSING_SOON_MS) return "closing_soon";
  return event.registration_status;
}

export const canRegisterNow = (state: RegistrationState) =>
  state === "open" || state === "closing_soon";

export const REGISTRATION_LABELS: Record<RegistrationState, string> = {
  off: "No registration needed",
  not_open: "Registration opens soon",
  open: "Registration open",
  closing_soon: "Closing soon",
  full: "Full",
  closed: "Registration closed",
};

/** "12 of 40 seats filled", or null when a seat count would say nothing. */
export function seatsLabel(event: ClubEvent): string | null {
  if (event.registration_enabled === false || event.registration_url) return null;
  const teams = event.team_enabled;
  if (event.capacity === null || event.capacity === undefined) {
    return event.registered_count > 0 ? `${event.registered_count} ${teams ? "teams " : ""}confirmed` : null;
  }
  return `${event.registered_count} of ${event.capacity} ${teams ? "teams confirmed" : "seats filled"}`;
}

export function eventPlace(event: ClubEvent): string {
  if (event.mode === "online") return "Online";
  return event.mode === "hybrid" ? `${event.venue} and online` : event.venue;
}

export function eventYear(event: ClubEvent): string | null {
  const start = parse(event.starts_at);
  if (!Number.isNaN(start)) {
    return new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, year: "numeric" }).format(start);
  }
  return event.event_date_label.match(/\b20\d{2}\b/)?.[0] ?? null;
}

// ---------- India Standard Time ----------
// The club runs on IST, so dates mean the same wherever an organiser's laptop thinks it is.

/** ISO timestamp to the value a datetime-local input expects. */
export function toIstInput(iso: string | null | undefined): string {
  const time = parse(iso);
  if (Number.isNaN(time)) return "";
  return new Date(time + 330 * 60_000).toISOString().slice(0, 16);
}

export function fromIstInput(value: string): string | null {
  const time = value ? Date.parse(`${value.slice(0, 16)}:00+05:30`) : NaN;
  return Number.isNaN(time) ? null : new Date(time).toISOString();
}

const part = (iso: string, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-IN", { timeZone: TIME_ZONE, ...options }).format(new Date(iso));
const TIME: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit", hour12: true };

export function formatIst(iso: string): string {
  const date = part(iso, { day: "numeric", month: "short", year: "numeric" });
  return `${part(iso, { weekday: "short" })}, ${date}, ${part(iso, TIME)}`;
}

/** "Fri, 12 Jun 2026, 4:00 pm to 6:00 pm", or both dates when it runs over several days. */
export function formatEventRange(startsAt: string, endsAt?: string | null): string {
  if (!endsAt) return formatIst(startsAt);
  const sameDay = toIstInput(startsAt).slice(0, 10) === toIstInput(endsAt).slice(0, 10);
  if (sameDay) return `${formatIst(startsAt)} to ${part(endsAt, TIME)}`;
  const day: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  const sameYear = toIstInput(startsAt).slice(0, 4) === toIstInput(endsAt).slice(0, 4);
  return `${part(startsAt, sameYear ? day : { ...day, year: "numeric" })} to ${part(endsAt, { ...day, year: "numeric" })}`;
}

/** Whether a published event is waiting for its publish time. */
export const automaticStage = (publishAt: string | null | undefined, now = Date.now()) =>
  parse(publishAt) > now ? "scheduled" : "live";

// ---------- Cards ----------

/** The part of an event a card needs. Worked out on the server, so pages stay light. */
export interface EventCardData {
  id: string;
  slug: string;
  title: string;
  summary: string;
  category: ClubEvent["category"];
  status: ClubEvent["status"];
  featured: boolean;
  dateLabel: string;
  year: string | null;
  place: string;
  seats: string | null;
  cover_image: string;
  registration: RegistrationState;
  photoCount: number;
}

export function toEventCard(event: ClubEvent): EventCardData {
  return {
    id: event.id,
    slug: event.slug,
    title: event.title,
    summary: event.summary,
    category: event.category,
    status: event.status,
    featured: event.featured,
    dateLabel: event.event_date_label,
    year: eventYear(event),
    place: eventPlace(event),
    seats: seatsLabel(event),
    cover_image: event.cover_image,
    registration: getRegistrationState(event),
    photoCount: event.gallery?.length ?? 0,
  };
}
