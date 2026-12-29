import React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { EventGallery } from "@/components/events/EventGallery";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import type { ClubEvent } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";
import {
  REGISTRATION_LABELS,
  eventPlace,
  getRegistrationState,
  seatsLabel,
  type EventCardData,
} from "@/lib/utilities/event-time";
import { formatRupees } from "@/lib/utilities/registration-status";
import { teamRules } from "@/lib/validations/team-registration";

const container = "page-container";
const inlineLink =
  "inline-flex items-center gap-gutter-xs font-label text-label-lg text-secondary transition-colors duration-state-change hover:text-primary";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-gutter-md">
      <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
      {children}
    </section>
  );
}

function Prose({ text }: { text: string }) {
  return (
    <div className="flex max-w-[68ch] flex-col gap-gutter-md font-body text-body-lg text-on-surface-variant">
      {text
        .split(/\n\s*\n/)
        .filter((p) => p.trim())
        .map((paragraph, index) => (
          <p key={index} className="text-pretty whitespace-pre-line break-words">
            {paragraph.trim()}
          </p>
        ))}
    </div>
  );
}

function Facts({ event, stacked = false }: { event: ClubEvent; stacked?: boolean }) {
  const isPast = event.status === "past";
  const organizers = event.organizers ?? [];
  const facts: Array<[string, React.ReactNode]> = [
    ["Date", event.event_date_label],
    [
      "Where",
      <>
        {eventPlace(event)}
        {event.mode !== "online" && event.venue_address && (
          <span className="block text-body-sm text-on-surface-variant">{event.venue_address}</span>
        )}
      </>,
    ],
  ];
  if (!isPast && event.eligibility) facts.push(["Who can join", event.eligibility]);
  const team = teamRules(event);
  if (!isPast && team) {
    facts.push([
      "Team size",
      team.min === team.max
        ? `Exactly ${team.min} members`
        : `Minimum: ${team.min} members | Maximum: ${team.max} members`,
    ]);
  }
  if (!isPast && event.payment_enabled && event.payment_amount) {
    facts.push(["Registration fee", `${formatRupees(event.payment_amount)} per team`]);
  }
  const seats = seatsLabel(event);
  if (!isPast && seats) facts.push([team ? "Teams" : "Seats", seats]);
  if (isPast && event.registered_count > 0) {
    facts.push(["Registered", `${event.registered_count} ${team ? "teams" : "students"}`]);
  }
  if (stacked && organizers.length > 0) {
    facts.push([
      "Organised by",
      <ul key="organizers">
        {organizers.map((person) => (
          <li key={person.name + person.role}>
            {person.name}
            {person.role && <span className="text-on-surface-variant">, {person.role}</span>}
          </li>
        ))}
      </ul>,
    ]);
  }

  return (
    <dl
      className={cn(
        "border-t border-border-strong",
        stacked ? "flex flex-col" : "grid grid-cols-1 gap-x-gutter-lg sm:grid-cols-2"
      )}
    >
      {facts.map(([label, value]) => (
        <div key={label} className="border-b border-soft-border py-gutter-md">
          <dt className="font-mono text-mono-sm uppercase text-outline">{label}</dt>
          <dd className="mt-gutter-xs break-words font-body text-body-md text-on-surface">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * The whole public event page between header and footer. The CMS renders the same component for its
 * preview, so organisers see exactly what visitors will.
 */
export function EventStory({
  event,
  registration,
  action,
  related = [],
  preview = false,
}: {
  event: ClubEvent;
  registration?: React.ReactNode;
  /** Main button, kept within reach on small screens where the registration panel is further down. */
  action?: { href: string; label: string };
  related?: EventCardData[];
  preview?: boolean;
}) {
  const isPast = event.status === "past";
  const schedule = event.schedule ?? [];
  const requirements = event.requirements ?? [];
  const speakers = event.speakers ?? [];
  const organizers = event.organizers ?? [];
  const partners = event.partners ?? [];
  const resources = event.resources ?? [];
  const highlights = event.highlights ?? [];
  const results = event.results ?? [];
  const photos = event.gallery ?? [];
  const state = getRegistrationState(event);

  const gallery = photos.length > 0 && (
    <section className="border-y border-soft-border bg-surface-container-low section-y">
      <div className={cn(container, "flex flex-col gap-gutter-lg")}>
        <h2 className="font-headline text-headline-md text-on-surface">
          {isPast ? "Photos from the event" : "Photos"}
        </h2>
        <EventGallery photos={photos} eventTitle={event.title} />
      </div>
    </section>
  );

  const details = (
    <>
      {highlights.length > 0 && (
        <Section title="Highlights">
          <ul className="flex flex-col">
            {highlights.map((item) => (
              <li
                key={item}
                className="border-t border-soft-border py-gutter-md font-body text-body-lg text-on-surface last:border-b"
              >
                {item}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {event.outcomes && (
        <Section title="Outcomes">
          <Prose text={event.outcomes} />
        </Section>
      )}
      {results.length > 0 && (
        <Section title="Results">
          <ol className="flex flex-col">
            {results.map((row) => (
              <li
                key={row.position + row.name}
                className="grid grid-cols-1 gap-gutter-xs border-t border-soft-border py-gutter-md last:border-b sm:grid-cols-[140px_1fr] sm:gap-gutter-lg"
              >
                <span className="font-mono text-mono-md text-secondary">{row.position}</span>
                <span>
                  <span className="block font-headline text-title-md text-on-surface">
                    {row.name}
                  </span>
                  {row.detail && (
                    <span className="font-body text-body-md text-on-surface-variant">
                      {row.detail}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {speakers.length > 0 && (
        <Section title={speakers.length === 1 ? "Speaker" : "Speakers"}>
          <ul className="flex flex-col gap-gutter-lg">
            {speakers.map((person) => (
              <li key={person.name + person.role} className="flex items-start gap-gutter-md">
                {person.photo_url && (
                  <span className="relative h-20 w-20 shrink-0 overflow-hidden rounded-md border border-soft-border">
                    <CinematicImage
                      src={person.photo_url}
                      alt=""
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </span>
                )}
                <div className="min-w-0">
                  <h3 className="font-headline text-title-md text-on-surface">{person.name}</h3>
                  {person.role && (
                    <p className="font-body text-body-sm text-secondary">{person.role}</p>
                  )}
                  {person.bio && (
                    <p className="mt-gutter-xs font-body text-body-md text-on-surface-variant">
                      {person.bio}
                    </p>
                  )}
                  {person.link_url && (
                    <a
                      href={person.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={cn(inlineLink, "mt-gutter-xs")}
                    >
                      Profile<span className="sr-only"> of {person.name}</span>
                      <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                    </a>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {schedule.length > 0 && (
        <Section title="Schedule">
          <ol className="flex flex-col">
            {schedule.map((slot, index) => (
              <li
                key={index}
                className="grid grid-cols-1 gap-gutter-xs border-t border-soft-border py-gutter-md last:border-b sm:grid-cols-[140px_1fr] sm:gap-gutter-lg"
              >
                <span className="font-mono text-mono-md text-secondary">{slot.time}</span>
                <span>
                  <span className="block font-headline text-title-md text-on-surface">
                    {slot.title}
                  </span>
                  {slot.detail && (
                    <span className="font-body text-body-md text-on-surface-variant">
                      {slot.detail}
                    </span>
                  )}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}
      {!isPast && requirements.length > 0 && (
        <Section title="What to bring">
          <ul className="list-disc space-y-gutter-xs pl-5 font-body text-body-md text-on-surface-variant marker:text-secondary">
            {requirements.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </Section>
      )}
      {!isPast && organizers.length > 0 && (
        <Section title="Organised by">
          <ul className="grid grid-cols-1 gap-gutter-sm font-body text-body-md sm:grid-cols-2">
            {organizers.map((person) => (
              <li key={person.name + person.role}>
                <span className="font-semibold text-on-surface">{person.name}</span>
                {person.role && (
                  <span className="block text-body-sm text-on-surface-variant">{person.role}</span>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {event.certificates && (
        <Section title="Certificates">
          <Prose text={event.certificates} />
        </Section>
      )}
      {resources.length > 0 && (
        <Section title="Links and resources">
          <ul className="flex flex-col gap-gutter-md">
            {resources.map((item) => (
              <li key={item.url + item.label}>
                <a href={item.url} target="_blank" rel="noopener noreferrer" className={inlineLink}>
                  {item.label}
                  <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                </a>
                {item.note && (
                  <p className="font-body text-body-sm text-on-surface-variant">{item.note}</p>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}
      {partners.length > 0 && (
        <Section title="Partners and sponsors">
          <ul className="flex flex-wrap gap-x-gutter-xl gap-y-gutter-md font-body text-body-md">
            {partners.map((item) => (
              <li key={item.name + item.kind}>
                {item.link_url ? (
                  <a
                    href={item.link_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-on-surface transition-colors duration-state-change hover:text-secondary"
                  >
                    {item.name}
                  </a>
                ) : (
                  <span className="font-semibold text-on-surface">{item.name}</span>
                )}
                <span className="block font-mono text-mono-sm uppercase text-outline">
                  {item.kind}
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </>
  );
  const hasDetails = Boolean(
    highlights.length ||
    event.outcomes ||
    results.length ||
    speakers.length ||
    schedule.length ||
    event.certificates ||
    resources.length ||
    partners.length ||
    (!isPast && (requirements.length || organizers.length))
  );

  const backLink = !preview && (
    <Link
      href={isPast ? "/events?view=past" : "/events"}
      className={cn(inlineLink, "min-h-[24px] w-fit")}
    >
      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
      <span>{isPast ? "Past events" : "All events"}</span>
    </Link>
  );
  const cover = event.cover_image ? (
    <CinematicImage
      src={event.cover_image}
      alt={event.cover_alt || ""}
      fill
      priority
      sizes={isPast ? "100vw" : "(max-width: 1024px) 100vw, 40vw"}
      className="object-cover"
    />
  ) : (
    <span className="flex h-full items-center justify-center bg-surface-container-low font-body text-body-sm text-outline">
      No cover photo yet
    </span>
  );

  return (
    <article>
      {isPast ? (
        <>
          <header className="bg-mist-mint pt-section-sm md:pt-section-md">
            <div className={cn(container, "flex flex-col gap-gutter-md pb-gutter-xl")}>
              {backLink}
              <p className="font-mono text-mono-sm uppercase text-secondary">
                {event.category} · {event.event_date_label}
              </p>
              <h1 className="max-w-[20ch] text-balance break-words font-display text-display-lg-mobile text-on-surface md:text-display-lg">
                {event.title}
              </h1>
              <p className="max-w-[60ch] text-pretty font-body text-body-lg text-on-surface-variant">
                {event.summary}
              </p>
            </div>
          </header>
          {/* The photo straddles the mint band and the page */}
          <div className="bg-[linear-gradient(to_bottom,var(--color-mist-mint)_50%,transparent_50%)]">
            <div className={container}>
              <div className="aspect-[4/3] overflow-hidden rounded-md border border-soft-border sm:aspect-[2/1]">
                {cover}
              </div>
            </div>
          </div>
        </>
      ) : (
        <header className="border-b border-soft-border bg-mist-mint section-y">
          <div className={cn(container, "flex flex-col gap-gutter-lg")}>
            {backLink}
            <div className="grid grid-cols-1 items-center gap-gutter-xl lg:grid-cols-12">
              <div className="flex min-w-0 flex-col gap-gutter-md lg:col-span-7">
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {event.status === "ongoing" && <Badge variant="accent">Happening now</Badge>}
                  <Badge variant={state === "full" ? "warning" : "neutral"}>
                    {REGISTRATION_LABELS[state]}
                  </Badge>
                  <Badge>{event.category}</Badge>
                </div>
                <h1 className="text-balance break-words font-display text-display-md-mobile text-on-surface md:text-display-md">
                  {event.title}
                </h1>
                <p className="max-w-[60ch] text-pretty font-body text-body-lg text-on-surface-variant">
                  {event.summary}
                </p>
                <Facts event={event} />
                {action && (
                  <ButtonLink href={action.href} className="w-full sm:w-fit lg:hidden">
                    {action.label}
                  </ButtonLink>
                )}
              </div>
              <div className="aspect-[4/3] overflow-hidden rounded-md border border-soft-border lg:col-span-5">
                {cover}
              </div>
            </div>
          </div>
        </header>
      )}

      <div
        className={cn(
          container,
          "grid grid-cols-1 gap-x-section-md gap-y-section-sm section-y lg:grid-cols-12"
        )}
      >
        <div
          className={cn(
            "flex min-w-0 flex-col gap-section-sm",
            isPast || registration ? "lg:col-span-7" : "lg:col-span-8"
          )}
        >
          {event.notice && (
            <p className="border-l-4 border-workshop-amber bg-warning-container px-gutter-md py-gutter-md font-body text-body-md text-on-warning-container">
              {event.notice}
            </p>
          )}
          {event.description && (
            <Section title="About this event">
              <Prose text={event.description} />
            </Section>
          )}
          {isPast && event.recap && (
            <Section title="How it went">
              <Prose text={event.recap} />
            </Section>
          )}
          {!isPast && details}
        </div>
        {isPast ? (
          <aside aria-label="Event facts" className="lg:col-span-4 lg:col-start-9">
            <Facts event={event} stacked />
            {registration && <div className="mt-gutter-lg">{registration}</div>}
          </aside>
        ) : (
          registration && (
            <aside id="register" className="scroll-mt-24 lg:col-span-5">
              <div className="flex flex-col gap-gutter-md rounded-md border border-soft-border bg-surface p-gutter-lg lg:sticky lg:top-24">
                {registration}
              </div>
            </aside>
          )
        )}
      </div>

      {gallery}

      {isPast && hasDetails && (
        <div className={cn(container, "section-y")}>
          <div className="flex max-w-3xl flex-col gap-section-sm">{details}</div>
        </div>
      )}

      {related.length > 0 && (
        <section className="border-t border-soft-border section-y">
          <div className={cn(container, "flex flex-col gap-gutter-lg")}>
            <h2 className="font-headline text-headline-md text-on-surface">
              {isPast ? "More from Build Club" : "Other events"}
            </h2>
            <ul className="grid grid-cols-1 gap-gutter-lg sm:grid-cols-2 lg:grid-cols-3">
              {related.map((item) => (
                <li key={item.id} className="group relative flex flex-col gap-gutter-sm">
                  <span className="block aspect-[16/9] overflow-hidden rounded-md border border-soft-border">
                    <CinematicImage
                      src={item.cover_image}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-cover transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
                    />
                  </span>
                  <span className="font-mono text-mono-sm uppercase text-outline">
                    {item.dateLabel}
                  </span>
                  <h3 className="font-headline text-title-md text-on-surface">
                    <Link
                      href={`/events/${item.slug}`}
                      className="after:absolute after:inset-0 hover:text-secondary"
                    >
                      {item.title}
                    </Link>
                  </h3>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
