"use client";

import React, { useState } from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import type { ClubProject } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";
import { REGISTRATION_LABELS, type EventCardData } from "@/lib/utilities/event-time";

interface TrackItem {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  tools: string[];
  deliverable: string;
  image: string;
}

const TRACKS: TrackItem[] = [
  {
    id: "clinics",
    title: "Learning Clinics",
    subtitle: "Beginner-Friendly Workshops",
    description:
      "Hands-on classes where older students teach circuit design, small microcontrollers (ESP32), Linux tools, and web development right at the workbench.",
    tools: ["Circuit Boards (KiCad)", "ESP32 Boards", "TypeScript", "Git"],
    deliverable: "A working breadboard circuit or live web app",
    image: "/images/activity-clinics.webp",
  },
  {
    id: "cycles",
    title: "Team Build Sprints",
    subtitle: "4-to-6 Week Group Projects",
    description:
      "Teams of students from different branches spend 4 to 6 weeks designing, wiring, and testing real hardware and software systems from first sketch to live demo.",
    tools: ["Robot Code (ROS2)", "3D Design (CAD)", "Next.js", "3D Printing"],
    deliverable: "Tested hardware or software project for Our Projects",
    image: "/images/activity-cycles.webp",
  },
  {
    id: "challenges",
    title: "Prototype Challenges",
    subtitle: "24-Hour Build Jams",
    description:
      "Fast-paced hardware and coding jams challenging student teams to turn an idea into a working live demo—real builds, not just slides.",
    tools: ["Test Scopes", "Bench Power Supplies", "Wireless Sensors", "React"],
    deliverable: "Live working demo at the end of the jam",
    image: "/images/activity-challenges.webp",
  },
  {
    id: "openlabs",
    title: "Open Lab Sessions",
    subtitle: "Open Workbench & Coding Hours",
    description:
      "Drop-in workshop hours for soldering, tuning sensors, and fixing tricky problems with friends.",
    tools: ["3D Web Graphics", "USB Sensor Streams", "Soldering Tools"],
    deliverable: "Weekly experiment notes and working test setups",
    image: "/images/activity-openlab.webp",
  },
  {
    id: "collab",
    title: "Collaborative Engineering",
    subtitle: "Cross-Department Teams",
    description:
      "Pairing Mechanical, Electronics, Electrical, Computer, Civil, and IT students on the same table so hardware, electronics, and web dashboards work together.",
    tools: ["3D Parts", "Device Messaging", "Databases", "Sensors"],
    deliverable: "Complete multi-branch student project",
    image: "/images/activity-collab.webp",
  },
  {
    id: "demos",
    title: "Technical Demonstrations",
    subtitle: "Project Reviews & Showcases",
    description:
      "Friendly workshop reviews where teams share their wiring plans, parts lists, mistakes they fixed, and live code with the whole club.",
    tools: ["Design Reviews", "Parts Lists", "Project Guides"],
    deliverable: "Published project story & code link",
    image: "/images/activity-demos.webp",
  },
];

function LinkedList({
  title,
  href,
  linkLabel,
  empty,
  rows,
}: {
  title: string;
  href: string;
  linkLabel: string;
  empty: string;
  rows: Array<{ id: string; href: string; title: string; detail: string; status: string }>;
}) {
  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex items-baseline justify-between gap-gutter-md border-b border-soft-border pb-gutter-sm">
        <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
        <Link href={href} className="font-label text-label-lg text-primary hover:text-secondary">
          {linkLabel} →
        </Link>
      </div>
      {rows.length === 0 ? (
        <p className="font-body text-body-md text-on-surface-variant">{empty}</p>
      ) : (
        <ul>
          {rows.map((row) => (
            <li key={row.id} className="border-b border-soft-border">
              <Link
                href={row.href}
                className="flex flex-wrap items-center justify-between gap-gutter-sm py-gutter-sm hover:text-secondary"
              >
                <span>
                  <span className="block font-headline text-title-md">{row.title}</span>
                  <span className="block font-body text-body-sm text-on-surface-variant">
                    {row.detail}
                  </span>
                </span>
                <Badge>{row.status}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function ActivitiesClient({
  projects,
  events,
}: {
  projects: ClubProject[];
  events: EventCardData[];
}) {
  const [activeId, setActiveId] = useState(TRACKS[0].id);
  const active = TRACKS.find((t) => t.id === activeId) ?? TRACKS[0];

  return (
    <div className="flex flex-col gap-section-md">
      <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
        <div className="border-t border-soft-border lg:col-span-5">
          {TRACKS.map((track, index) => {
            const selected = track.id === active.id;
            return (
              <button
                key={track.id}
                type="button"
                aria-pressed={selected}
                aria-controls="activity-detail"
                onClick={() => setActiveId(track.id)}
                className={cn(
                  "flex w-full items-baseline gap-gutter-md border-b border-soft-border px-gutter-sm py-gutter-md text-left transition-colors duration-state-change ease-state-change",
                  selected ? "bg-mist-mint" : "hover:bg-surface-container-low"
                )}
              >
                <span className="font-mono text-mono-sm text-outline">{`0${index + 1}`}</span>
                <span className="flex flex-col gap-gutter-xs">
                  <span className="font-headline text-title-md text-on-surface">{track.title}</span>
                  <span className="font-body text-body-sm text-on-surface-variant">
                    {track.subtitle}
                  </span>
                </span>
              </button>
            );
          })}
        </div>

        <article
          id="activity-detail"
          aria-live="polite"
          className="overflow-hidden rounded-md border border-soft-border bg-clean-off-white lg:col-span-7"
        >
          <div className="aspect-[16/9] border-b border-soft-border">
            <CinematicImage
              key={active.id}
              src={active.image}
              alt=""
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 660px"
              className="object-cover"
            />
          </div>
          <div className="flex flex-col gap-gutter-lg p-gutter-lg md:p-gutter-xl">
            <div className="flex flex-col gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-on-surface">{active.title}</h2>
              <p className="text-pretty font-body text-body-md text-on-surface-variant">
                {active.description}
              </p>
            </div>
            <div className="grid grid-cols-1 gap-gutter-lg border-t border-soft-border pt-gutter-lg sm:grid-cols-2">
              <div className="flex flex-col gap-gutter-sm">
                <h3 className="font-label text-label-lg text-on-surface">Tools and tech</h3>
                <div className="flex flex-wrap gap-gutter-xs">
                  {active.tools.map((tool) => (
                    <Badge key={tool} mono={false}>
                      {tool}
                    </Badge>
                  ))}
                </div>
              </div>
              <div className="flex flex-col gap-gutter-sm">
                <h3 className="font-label text-label-lg text-on-surface">What you build</h3>
                <p className="font-body text-body-md text-on-surface-variant">
                  {active.deliverable}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap gap-gutter-md">
              <ButtonLink href="/join">Join Us</ButtonLink>
              <ButtonLink href="/events" variant="secondary">
                View events
              </ButtonLink>
            </div>
          </div>
        </article>
      </div>

      <div className="grid grid-cols-1 gap-gutter-xl lg:grid-cols-2">
        <LinkedList
          title="Current Projects"
          href="/projects"
          linkLabel="All projects"
          empty="Projects will be listed here once they are published."
          rows={projects.slice(0, 3).map((p) => ({
            id: p.id,
            href: `/projects/${p.slug}`,
            title: p.title,
            detail: p.category,
            status: p.status,
          }))}
        />
        <LinkedList
          title="Upcoming Events"
          href="/events"
          linkLabel="All events"
          empty="Events will be listed here once dates are confirmed."
          rows={events
            .filter((ev) => ev.status !== "past")
            .slice(0, 3)
            .map((ev) => ({
              id: ev.id,
              href: `/events/${ev.slug}`,
              title: ev.title,
              detail: [ev.category, ev.dateLabel].filter(Boolean).join(", "),
              status: REGISTRATION_LABELS[ev.registration],
            }))}
        />
      </div>
    </div>
  );
}
