import type { ClubEvent } from "@/lib/types/domain";

const DEFAULT_DURATION_MS = 3 * 60 * 60 * 1000;

/** Dated events move from upcoming to ongoing to past by themselves; undated ones keep the CMS value. */
export function withCurrentLifecycle(event: ClubEvent, now = Date.now()): ClubEvent {
  const start = event.starts_at ? Date.parse(event.starts_at) : NaN;
  if (Number.isNaN(start) || event.status === "past") return event;
  const parsedEnd = event.ends_at ? Date.parse(event.ends_at) : NaN;
  const end = Number.isNaN(parsedEnd) ? start + DEFAULT_DURATION_MS : parsedEnd;
  const status = now >= end ? "past" : now >= start ? "ongoing" : "upcoming";
  return { ...event, status };
}

/** Current and upcoming first (soonest first), then past events (most recent first). */
export function sortEventsForDisplay(events: ClubEvent[]): ClubEvent[] {
  const time = (e: ClubEvent) => (e.starts_at ? Date.parse(e.starts_at) : NaN);
  return [...events].sort((a, b) => {
    const aPast = a.status === "past";
    const bPast = b.status === "past";
    if (aPast !== bPast) return aPast ? 1 : -1;
    if (a.featured !== b.featured) return a.featured ? -1 : 1;
    const at = time(a);
    const bt = time(b);
    if (Number.isNaN(at) || Number.isNaN(bt)) {
      if (Number.isNaN(at) !== Number.isNaN(bt)) return Number.isNaN(at) ? 1 : -1;
      return b.created_at.localeCompare(a.created_at);
    }
    return aPast ? bt - at : at - bt;
  });
}
