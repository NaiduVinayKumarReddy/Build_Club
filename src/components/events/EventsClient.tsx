"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { ClubEvent, EventLifecycleStatus } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";
import {
  REGISTRATION_LABELS,
  canRegisterNow,
  type EventCardData,
} from "@/lib/utilities/event-time";

export type EventView = "all" | EventLifecycleStatus;

const VIEWS: Array<{ id: EventView; label: string }> = [
  { id: "all", label: "All Events" },
  { id: "upcoming", label: "Upcoming" },
  { id: "ongoing", label: "Ongoing" },
  { id: "past", label: "Past Events" },
];

const CATEGORIES: Array<ClubEvent["category"]> = [
  "Workshop",
  "Hackathon",
  "Open Lab",
  "Talk",
  "Build Sprint",
];

const controlClass =
  "min-h-[44px] w-full rounded-sm border border-soft-border bg-clean-off-white py-gutter-sm font-body text-body-md text-on-surface transition-colors duration-state-change ease-state-change placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-mist-mint";

const BADGE_VARIANTS = {
  off: "neutral",
  not_open: "neutral",
  open: "highlight",
  closing_soon: "accent",
  full: "warning",
  closed: "neutral",
} as const;

function EventCard({
  event,
  priority,
  wide,
}: {
  event: EventCardData;
  priority: boolean;
  /** A single event fills the row instead of leaving half of it empty. */
  wide: boolean;
}) {
  const canRegister = canRegisterNow(event.registration);
  return (
    <article
      className={cn(
        "group flex flex-col overflow-hidden rounded-md border border-soft-border bg-clean-off-white transition-colors duration-state-change ease-state-change hover:border-border-strong",
        wide && "md:col-span-2 md:flex-row"
      )}
    >
      <div
        className={cn(
          "aspect-[16/9] overflow-hidden border-b border-soft-border",
          wide && "md:aspect-auto md:min-h-[320px] md:w-1/2 md:border-r md:border-b-0"
        )}
      >
        <CinematicImage
          src={event.cover_image}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, 580px"
          className="object-cover transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex flex-1 flex-col gap-gutter-md p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase text-secondary">
            {event.featured ? "Featured · " : ""}
            {event.category}
          </span>
          {event.status === "ongoing" ? (
            <Badge variant="accent">Happening now</Badge>
          ) : (
            <Badge variant={BADGE_VARIANTS[event.registration]}>
              {REGISTRATION_LABELS[event.registration]}
            </Badge>
          )}
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h3 className="text-balance font-headline text-headline-sm text-on-surface">
            <Link href={`/events/${event.slug}`} className="hover:text-secondary">
              {event.title}
            </Link>
          </h3>
          <p className="font-label text-label-lg text-on-surface">{event.dateLabel}</p>
          <p className="text-pretty font-body text-body-md text-on-surface-variant">
            {event.summary}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-gutter-md border-t border-soft-border pt-gutter-md">
          <p className="font-body text-body-sm text-on-surface-variant">
            <span className="block">{event.place}</span>
            {event.seats && <span className="block tabular-nums">{event.seats}</span>}
          </p>
          <ButtonLink
            href={`/events/${event.slug}${canRegister ? "#register" : ""}`}
            variant={canRegister ? "primary" : "secondary"}
          >
            {canRegister ? "Register" : "View details"}
            <span className="sr-only"> for {event.title}</span>
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

/** Past events read as a logbook: one line per event, newest first. */
function PastEventRow({ event }: { event: EventCardData }) {
  return (
    <li className="group relative grid grid-cols-[96px_1fr] items-start gap-gutter-md border-t border-soft-border py-gutter-md last:border-b sm:grid-cols-[200px_1fr] sm:gap-gutter-lg sm:py-gutter-lg">
      <div className="aspect-[4/3] overflow-hidden rounded border border-soft-border">
        <CinematicImage
          src={event.cover_image}
          alt=""
          fill
          sizes="(max-width: 640px) 96px, 200px"
          className="object-cover transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-gutter-xs">
        <p className="font-mono text-mono-sm uppercase text-outline">
          {event.category} · {event.dateLabel}
        </p>
        <h3 className="text-balance break-words font-headline text-title-md text-on-surface sm:text-headline-sm">
          <Link
            href={`/events/${event.slug}`}
            className="after:absolute after:inset-0 group-hover:text-secondary"
          >
            {event.title}
          </Link>
        </h3>
        <p className="line-clamp-2 max-w-[68ch] font-body text-body-sm text-on-surface-variant sm:text-body-md">
          {event.summary}
        </p>
        <p className="font-body text-body-sm text-outline">
          {[
            event.place,
            event.photoCount > 0 &&
              `${event.photoCount} ${event.photoCount === 1 ? "photo" : "photos"}`,
          ]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </div>
    </li>
  );
}

export function EventsClient({
  events,
  initialView = "all",
}: {
  events: EventCardData[];
  initialView?: EventView;
}) {
  const [view, setView] = useState<EventView>(initialView);
  const [category, setCategory] = useState("all");
  const [year, setYear] = useState("all");
  const [query, setQuery] = useState("");

  const tabs = VIEWS.map((tab) => ({
    id: tab.id,
    label: `${tab.label} (${
      tab.id === "all" ? events.length : events.filter((e) => e.status === tab.id).length
    })`,
  }));
  const years = useMemo(
    () =>
      [...new Set(events.filter((e) => e.status === "past").map((e) => e.year))]
        .filter((y): y is string => Boolean(y))
        .sort((a, b) => b.localeCompare(a)),
    [events]
  );

  // The address keeps the tab, so an archive link can be shared and Back returns to it
  const changeView = (next: EventView) => {
    setView(next);
    setYear("all");
    window.history.replaceState(null, "", next === "all" ? "/events" : `/events?view=${next}`);
  };
  const reset = () => {
    changeView("all");
    setCategory("all");
    setQuery("");
  };

  const q = query.trim().toLowerCase();
  const filtered = events.filter(
    (event) =>
      (view === "all" || event.status === view) &&
      (category === "all" || event.category === category) &&
      (year === "all" || event.year === year) &&
      (!q ||
        [event.title, event.summary, event.category, event.place].some((text) =>
          text.toLowerCase().includes(q)
        ))
  );
  const current = filtered.filter((e) => e.status !== "past");
  const past = filtered.filter((e) => e.status === "past");
  const pastByYear = years.length > 1 ? [...years, null] : [undefined];

  return (
    <>
      <div className="mb-gutter-xl flex flex-col justify-between gap-gutter-lg border-b border-soft-border pb-gutter-md lg:flex-row lg:items-end">
        <UnderlineTabs
          tabs={tabs}
          active={view}
          onChange={changeView}
          label="Event status"
          panelId="panel-events"
        />
        <div className="flex flex-col items-stretch gap-gutter-md sm:flex-row sm:items-center">
          <label className="relative flex min-w-0 flex-1 items-center sm:min-w-[240px]">
            <span className="sr-only">Search events</span>
            <Icon
              name="search"
              size={18}
              className="pointer-events-none absolute left-gutter-md text-outline"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search workshops..."
              className={`${controlClass} pl-10 pr-gutter-md`}
            />
          </label>
          <label className="sm:min-w-[160px]">
            <span className="sr-only">Filter by event type</span>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className={`${controlClass} px-gutter-md`}
            >
              <option value="all">All Types</option>
              {CATEGORIES.map((item) => (
                <option key={item}>{item}</option>
              ))}
            </select>
          </label>
          {view === "past" && years.length > 1 && (
            <label className="sm:min-w-[130px]">
              <span className="sr-only">Filter by year</span>
              <select
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className={`${controlClass} px-gutter-md`}
              >
                <option value="all">All years</option>
                {years.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      <div id="panel-events" role="tabpanel" aria-labelledby={`panel-events-tab-${view}`}>
        <p role="status" className="sr-only">
          {filtered.length} {filtered.length === 1 ? "event" : "events"} shown
        </p>
        {filtered.length > 0 ? (
          <div className="flex flex-col gap-section-sm md:gap-section-md">
            {current.length > 0 && (
              <section aria-labelledby="current-events" className="flex flex-col gap-gutter-lg">
                <h2
                  id="current-events"
                  className={
                    past.length > 0 ? "font-headline text-headline-md text-on-surface" : "sr-only"
                  }
                >
                  {current.some((e) => e.status === "ongoing") ? "Now and next" : "Coming up"}
                </h2>
                <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
                  {current.map((event, index) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      priority={index === 0}
                      wide={current.length === 1}
                    />
                  ))}
                </div>
              </section>
            )}
            {past.length > 0 && (
              <section aria-labelledby="past-events" className="flex flex-col gap-gutter-lg">
                <div className="flex flex-col gap-gutter-xs">
                  <h2 id="past-events" className="font-headline text-headline-md text-on-surface">
                    Past events
                  </h2>
                  <p className="font-body text-body-md text-on-surface-variant">
                    What we built, who joined in and how it went.
                  </p>
                </div>
                {pastByYear.map((groupYear) => {
                  const rows =
                    groupYear === undefined ? past : past.filter((e) => e.year === groupYear);
                  if (rows.length === 0) return null;
                  return (
                    <div key={groupYear ?? "undated"} className="flex flex-col gap-gutter-sm">
                      {groupYear !== undefined && (
                        <p className="font-mono text-mono-md text-secondary">
                          {groupYear ?? "Earlier"}
                        </p>
                      )}
                      <ul>
                        {rows.map((event) => (
                          <PastEventRow key={event.id} event={event} />
                        ))}
                      </ul>
                    </div>
                  );
                })}
              </section>
            )}
          </div>
        ) : (
          <div className="py-section-sm md:py-section-md">
            <div className="mx-auto flex max-w-xl flex-col items-center gap-gutter-md rounded-md border border-soft-border bg-clean-off-white p-gutter-xl text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-soft-border bg-mist-mint text-on-mist-mint">
                <Icon name="calendar_today" size={24} />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <h2 className="font-headline text-headline-md text-on-surface">
                  {events.length === 0 ? "No events published yet" : "No matching events"}
                </h2>
                <p className="text-pretty font-body text-body-md text-on-surface-variant">
                  {events.length === 0
                    ? "New workshops, build jams, and open lab sessions will be published here as soon as coordinates and venues are confirmed."
                    : "Reset the filters to see every BUILD CLUB event."}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
                <Button type="button" variant="secondary" onClick={reset}>
                  Reset Filters
                </Button>
                <ButtonLink href="/join">Join for Updates</ButtonLink>
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
