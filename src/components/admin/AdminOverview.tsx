"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button, ButtonLink } from "@/components/ui/Button";
import type { AdminAction } from "@/lib/auth/permissions";
import type { ResourceName } from "@/lib/data/admin-mutations";
import type { DemoDatabase } from "@/lib/data/demo-store";
import { formatDateShort } from "@/lib/utilities/cn";
import { sortEventsForDisplay, withCurrentLifecycle } from "@/lib/utilities/event-time";
import { overallStatus } from "@/lib/utilities/registration-status";

const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function Panel({
  title,
  href,
  linkLabel,
  children,
}: {
  title: string;
  href: string;
  linkLabel: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0">
      <div className="flex items-baseline justify-between gap-4 border-b border-border-strong pb-2">
        <h2 className="font-display text-lg font-semibold">{title}</h2>
        <Link
          href={href}
          className="inline-flex min-h-[24px] shrink-0 items-center text-sm font-semibold text-accent-text underline-offset-4 hover:underline"
        >
          {linkLabel}
        </Link>
      </div>
      {children}
    </section>
  );
}

const empty = "py-5 text-sm text-text-secondary";
const row = "flex items-center justify-between gap-4 border-b border-border py-3";

/** The first screen: what needs somebody today, then what is coming up. */
export function AdminOverview({
  data,
  busy,
  allowed,
  onToggleMembership,
}: {
  data: DemoDatabase;
  busy: boolean;
  allowed: (resource: ResourceName, action: AdminAction) => boolean;
  onToggleMembership: () => void;
}) {
  const events = data.events.filter((e) => !e.is_archived);
  const live = sortEventsForDisplay(
    events.filter((e) => e.is_published).map((e) => withCurrentLifecycle(e))
  );
  const upcoming = live.filter((e) => e.status !== "past");
  const count = <T extends { status: string }>(items: T[], ...statuses: string[]) =>
    items.filter((item) => statuses.includes(item.status)).length;

  const registrations = count(data.registrations, "pending", "waitlisted");
  const applications = count(data.applications, "pending");
  const messages = count(data.messages, "unread");
  const drafts = events.filter((e) => !e.is_published).length;
  const withoutRecap = live.filter(
    (e) => e.status === "past" && !e.recap && !e.gallery?.length
  ).length;

  const todo = (
    [
      [
        "registrations",
        registrations,
        `${plural(registrations, "event registration")} to review`,
        "/admin/registrations",
      ],
      [
        "applications",
        applications,
        `${plural(applications, "membership application")} to review`,
        "/admin/applications",
      ],
      ["messages", messages, `${plural(messages, "unread message")}`, "/admin/messages"],
      ["events", drafts, `${plural(drafts, "event draft")} not published yet`, "/admin/events"],
      [
        "events",
        withoutRecap,
        `${plural(withoutRecap, "past event")} without photos or a recap`,
        "/admin/events",
      ],
    ] as Array<[ResourceName, number, string, string]>
  ).filter(
    ([resource, n]) => n > 0 && allowed(resource, resource === "events" ? "update" : "read")
  );

  const totals = (
    [
      ["events", "Published events", live.length, "/admin/events"],
      ["team", "Team members", data.team.filter((t) => t.is_published).length, "/admin/team"],
      [
        "projects",
        "Projects",
        data.projects.filter((p) => p.is_published).length,
        "/admin/projects",
      ],
      ["members", "Signed-up students", data.members.length, "/admin/members"],
    ] as Array<[ResourceName, string, number, string]>
  ).filter(([resource]) => allowed(resource, "read"));

  const open = data.settings.membership_open;

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center gap-3">
        {allowed("events", "create") && (
          <ButtonLink href="/admin/events?new=1">
            <Plus className="h-4 w-4" aria-hidden="true" />
            New event
          </ButtonLink>
        )}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded border border-border px-4 py-1.5">
          <p className="text-sm">
            Membership applications are <strong>{open ? "open" : "closed"}</strong>
          </p>
          {allowed("settings", "update") && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={onToggleMembership}
            >
              {open ? "Close applications" : "Open applications"}
            </Button>
          )}
        </div>
      </div>

      <section>
        <h2 className="border-b border-border-strong pb-2 font-display text-lg font-semibold">
          Needs attention
        </h2>
        {todo.length === 0 ? (
          <p className={empty}>You are up to date.</p>
        ) : (
          <ul>
            {todo.map(([, , label, href]) => (
              <li key={label}>
                <Link
                  href={href}
                  className="group flex min-h-[48px] items-center justify-between gap-4 border-b border-border text-sm font-semibold hover:text-accent-text"
                >
                  {label}
                  <ArrowRight
                    className="h-4 w-4 transition-transform duration-state-change group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
        {allowed("events", "read") && (
          <Panel title="Coming up" href="/admin/events" linkLabel="All events">
            {upcoming.length === 0 ? (
              <p className={empty}>No upcoming event is published.</p>
            ) : (
              <ul>
                {upcoming.slice(0, 5).map((event) => (
                  <li key={event.id} className={row}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{event.title}</p>
                      <p className="truncate text-sm text-text-muted">{event.event_date_label}</p>
                    </div>
                    {event.registration_enabled !== false && (
                      <span className="shrink-0 text-sm text-text-secondary tabular-nums">
                        {event.registered_count}
                        {event.capacity ? ` of ${event.capacity}` : ""} confirmed
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {allowed("registrations", "read") && (
          <Panel
            title="Latest registrations"
            href="/admin/registrations"
            linkLabel="All registrations"
          >
            {data.registrations.length === 0 ? (
              <p className={empty}>No registrations yet.</p>
            ) : (
              <ul>
                {data.registrations.slice(0, 5).map((r) => (
                  <li key={r.id} className={row}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">
                        {r.team_members ? r.team_name : r.full_name}
                      </p>
                      <p className="truncate text-sm text-text-muted">
                        {r.event_title || r.event_id}
                      </p>
                    </div>
                    <Badge variant={overallStatus(r).variant}>
                      {overallStatus(r).label}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {allowed("applications", "read") && (
          <Panel
            title="Latest applications"
            href="/admin/applications"
            linkLabel="All applications"
          >
            {data.applications.length === 0 ? (
              <p className={empty}>No applications yet.</p>
            ) : (
              <ul>
                {data.applications.slice(0, 5).map((a) => (
                  <li key={a.id} className={row}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{a.full_name}</p>
                      <p className="truncate text-sm text-text-muted">
                        {a.primary_track}, {formatDateShort(a.created_at)}
                      </p>
                    </div>
                    <Badge variant={a.status === "accepted" ? "success" : "neutral"}>
                      {a.status}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {totals.length > 0 && (
          <section>
            <h2 className="border-b border-border-strong pb-2 font-display text-lg font-semibold">
              On the website
            </h2>
            <dl>
              {totals.map(([, label, value, href]) => (
                <div key={label} className={row}>
                  <dt>
                    <Link
                      href={href}
                      className="inline-flex min-h-[24px] items-center text-sm underline-offset-4 hover:underline"
                    >
                      {label}
                    </Link>
                  </dt>
                  <dd className="text-sm font-semibold tabular-nums">{value}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
      </div>
    </div>
  );
}
