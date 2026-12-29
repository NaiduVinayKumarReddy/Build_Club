"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { ClubEvent, EventLifecycleStatus } from "@/lib/types/domain";

type StatusFilter = "all" | EventLifecycleStatus;

const STATUS_TABS: Array<{ id: StatusFilter; label: string }> = [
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

function registrationBadge(event: ClubEvent) {
  if (event.status === "past") return <Badge>Event ended</Badge>;
  switch (event.registration_status) {
    case "open":
      return <Badge variant="highlight">Registration open</Badge>;
    case "closing_soon":
      return <Badge variant="accent">Closing soon</Badge>;
    case "full":
      return <Badge variant="warning">Full</Badge>;
    default:
      return <Badge>Registration closed</Badge>;
  }
}

function EventCard({ event, priority }: { event: ClubEvent; priority: boolean }) {
  const canRegister =
    event.status !== "past" &&
    (event.registration_status === "open" || event.registration_status === "closing_soon");
  return (
    <article className="flex flex-col overflow-hidden rounded-md border border-soft-border bg-clean-off-white">
      <div className="aspect-[16/9] border-b border-soft-border">
        <CinematicImage
          src={event.cover_image}
          alt=""
          fill
          priority={priority}
          sizes="(max-width: 768px) 100vw, 560px"
          className="object-cover"
        />
      </div>
      <div className="flex flex-1 flex-col gap-gutter-md p-gutter-lg">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase text-secondary">
            {event.category} · {event.event_date_label}
          </span>
          {registrationBadge(event)}
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-sm text-on-surface">
            <Link href={`/events/${event.slug}`} className="hover:text-secondary">
              {event.title}
            </Link>
          </h2>
          <p className="text-pretty font-body text-body-md text-on-surface-variant">
            {event.summary}
          </p>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-gutter-md border-t border-soft-border pt-gutter-md">
          <p className="font-body text-body-sm text-on-surface-variant">
            <span className="block">{event.venue}</span>
            <span className="block tabular-nums">
              {event.registered_count} of {event.capacity} seats filled
            </span>
          </p>
          <ButtonLink
            href={`/events/${event.slug}${canRegister ? "#register" : ""}`}
            variant={canRegister ? "primary" : "secondary"}
          >
            {canRegister ? "Register" : "View details"}
          </ButtonLink>
        </div>
      </div>
    </article>
  );
}

export function EventsClient({ events }: { events: ClubEvent[] }) {
  const [status, setStatus] = useState<StatusFilter>("all");
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const tabs = STATUS_TABS.map((tab) => ({
    id: tab.id,
    label: `${tab.label} (${
      tab.id === "all" ? events.length : events.filter((e) => e.status === tab.id).length
    })`,
  }));

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter(
      (event) =>
        (status === "all" || event.status === status) &&
        (category === "all" || event.category === category) &&
        (!q ||
          [event.title, event.summary, event.category, event.venue].some((text) =>
            text.toLowerCase().includes(q),
          )),
    );
  }, [events, status, category, query]);

  const reset = () => {
    setStatus("all");
    setCategory("all");
    setQuery("");
  };

  return (
    <>
      <div className="mb-gutter-xl flex flex-col justify-between gap-gutter-lg border-b border-soft-border pb-gutter-md lg:flex-row lg:items-end">
        <UnderlineTabs
          tabs={tabs}
          active={status}
          onChange={setStatus}
          label="Event status"
          panelId="panel-events"
        />
        <div className="flex flex-col items-stretch gap-gutter-md sm:flex-row sm:items-center">
          <label className="relative flex min-w-[240px] items-center">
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
          <label className="min-w-[160px]">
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
        </div>
      </div>

      <div id="panel-events" role="tabpanel" aria-labelledby={`panel-events-tab-${status}`}>
        {filtered.length > 0 ? (
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2">
            {filtered.map((event, index) => (
              <EventCard key={event.id} event={event} priority={index === 0} />
            ))}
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
