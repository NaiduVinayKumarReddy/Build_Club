"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarX2, Clock, Search } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Badge } from "@/components/ui/Badge";
import { playUiTickSound } from "@/lib/audio/forge-audio";
import type { ClubEvent, EventLifecycleStatus } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

const STATUS_TABS: Array<{ id: "all" | EventLifecycleStatus; label: string }> = [
  { id: "all", label: "ALL SESSIONS" },
  { id: "upcoming", label: "UPCOMING" },
  { id: "ongoing", label: "ONGOING" },
  { id: "past", label: "PAST ARCHIVE" },
];

function EventCountdown({ startsAt }: { startsAt: string | null }) {
  const [label, setLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!startsAt) return;
    const target = new Date(startsAt).getTime();
    if (Number.isNaN(target)) return;

    const update = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setLabel("IN SESSION / ARCHIVE");
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const mins = Math.floor((diff / (1000 * 60)) % 60);
      setLabel(`T-${days}D ${String(hours).padStart(2, "0")}H ${String(mins).padStart(2, "0")}M`);
    };

    update();
    const id = window.setInterval(update, 60000);
    return () => window.clearInterval(id);
  }, [startsAt]);

  if (!label) return null;

  return (
    <span className="inline-flex items-center gap-1 rounded border border-accent-secondary/35 bg-obsidian/85 px-2 py-1 font-mono text-[10px] text-accent-secondary tabular-nums">
      <Clock className="h-3 w-3" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function EventsClient({ events }: { events: ClubEvent[] }) {
  const { soundEnabled } = useCinematic();
  const [statusFilter, setStatusFilter] = useState<"all" | EventLifecycleStatus>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [query, setQuery] = useState("");

  const categories = useMemo(() => {
    const set = new Set(events.map((e) => e.category));
    return ["all", ...Array.from(set)];
  }, [events]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return events.filter((ev) => {
      if (statusFilter !== "all" && ev.status !== statusFilter) return false;
      if (categoryFilter !== "all" && ev.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ev.title.toLowerCase().includes(q) ||
        ev.summary.toLowerCase().includes(q) ||
        ev.category.toLowerCase().includes(q) ||
        ev.venue.toLowerCase().includes(q)
      );
    });
  }, [events, statusFilter, categoryFilter, query]);

  return (
    <div className="flex flex-col gap-8">
      {/* Control Room Filter Strip */}
      <div className="glass-metal flex flex-col gap-4 rounded-lg p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Event status">
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.id;
            const count =
              tab.id === "all"
                ? events.length
                : events.filter((e) => e.status === tab.id).length;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  if (soundEnabled) playUiTickSound();
                  setStatusFilter(tab.id);
                }}
                className={cn(
                  "inline-flex items-center gap-2 rounded px-3.5 py-2 font-mono text-[11px] font-semibold tracking-wider transition-colors cursor-pointer",
                  active
                    ? "bg-accent-secondary text-obsidian"
                    : "border border-border bg-surface-secondary text-titanium hover:text-soft-white"
                )}
              >
                <span>{tab.label}</span>
                <span className="opacity-75 tabular-nums">({count})</span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  if (soundEnabled) playUiTickSound();
                  setCategoryFilter(cat);
                }}
                className={cn(
                  "rounded px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-wider transition-colors cursor-pointer",
                  categoryFilter === cat
                    ? "border border-accent bg-accent/15 text-accent"
                    : "border border-border bg-surface-secondary text-text-muted hover:text-soft-white"
                )}
              >
                {cat === "all" ? "ALL TYPES" : cat}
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
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search sessions..."
              aria-label="Search events"
              className="w-full rounded border border-border bg-surface-secondary py-2 pr-3 pl-9 font-mono text-xs text-soft-white placeholder:text-text-muted focus:border-accent-secondary focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* Perforated Cinema Schedule Tickets */}
      {filtered.length === 0 ? (
        <div className="glass-metal flex flex-col items-center gap-3 rounded-lg p-12 text-center">
          <CalendarX2 className="h-9 w-9 text-text-muted" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-soft-white">
            No matching sessions in control log
          </h2>
          <p className="text-sm text-titanium">
            Reset your filters or search query to inspect all BUILD CLUB events.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((ev, idx) => {
            const isPast = ev.status === "past";
            const seatRatio = Math.min(
              100,
              Math.round((ev.registered_count / Math.max(1, ev.capacity)) * 100)
            );
            const statusVariant =
              ev.registration_status === "open"
                ? "success"
                : ev.registration_status === "closing_soon"
                ? "warning"
                : "error";

            return (
              <TiltCard
                key={ev.id}
                maxTilt={4}
                className={cn(
                  "group flex flex-col justify-between",
                  isPast && "opacity-75 grayscale-[30%]"
                )}
              >
                <div>
                  <Link
                    href={`/events/${ev.slug}`}
                    data-cursor="VIEW"
                    className="relative block h-56 overflow-hidden sm:h-64"
                  >
                    <CinematicImage
                      src={ev.cover_image}
                      alt={ev.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 50vw"
                      className={cn(
                        "object-cover transition-transform duration-700 group-hover:scale-[1.05]",
                        isPast && "grayscale-[55%]"
                      )}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />
                    <div className="absolute top-3.5 right-3.5 left-3.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-2">
                        <Badge variant="neutral">
                          EVT {"//"} {String(idx + 1).padStart(2, "0")}
                        </Badge>
                        <Badge variant={statusVariant}>
                          {ev.registration_status === "open"
                            ? "REGISTRATION OPEN"
                            : ev.registration_status === "closing_soon"
                            ? "CLOSING SOON"
                            : "FULL / ARCHIVED"}
                        </Badge>
                      </div>
                      {!isPast && <EventCountdown startsAt={ev.starts_at} />}
                    </div>
                  </Link>

                  <div className="flex flex-col gap-3 p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-titanium">
                      <span className="text-accent-secondary uppercase">{ev.category}</span>
                      <span>{ev.event_date_label}</span>
                    </div>

                    <Link href={`/events/${ev.slug}`}>
                      <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white transition-colors group-hover:text-accent">
                        {ev.title}
                      </h2>
                    </Link>

                    <p className="text-sm leading-relaxed text-titanium">{ev.summary}</p>

                    <div className="glass-metal-subtle mt-1 rounded p-3">
                      <div className="flex items-center justify-between font-mono text-[10px]">
                        <span className="text-text-muted">WORKBENCH SEATS</span>
                        <span className="text-accent-secondary tabular-nums">
                          {ev.registered_count} / {ev.capacity} REGISTERED
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-obsidian">
                        <div
                          className={cn(
                            "h-full transition-all duration-500",
                            isPast
                              ? "bg-titanium/50"
                              : "bg-accent-secondary shadow-[0_0_8px_#C6F24E]"
                          )}
                          style={{ width: `${seatRatio}%` }}
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Ticket Perforation Stub Divider */}
                <div className="relative border-t border-dashed border-border-strong px-6 py-4">
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 -left-2 h-4 w-4 rounded-full bg-obsidian"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 -right-2 h-4 w-4 rounded-full bg-obsidian"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span className="truncate font-mono text-[11px] text-text-muted">
                      TICKET ADMIT {"//"} {ev.venue}
                    </span>
                    <Link
                      href={`/events/${ev.slug}${ev.registration_status === "open" || ev.registration_status === "closing_soon" ? "#register" : ""}`}
                      className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-accent hover:text-accent-hover"
                    >
                      <span>
                        {ev.registration_status === "open" ||
                        ev.registration_status === "closing_soon"
                          ? "RESERVE BENCH SLOT"
                          : "INSPECT ARCHIVE"}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
