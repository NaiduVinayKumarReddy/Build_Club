import React, { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { ArrowUpRight } from "lucide-react";
import { EventStory } from "@/components/events/EventStory";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { EventRegistrationForm } from "@/components/forms/EventRegistrationForm";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { DraftPreviewBanner } from "@/components/site/DraftPreviewBanner";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { canPreviewDrafts } from "@/lib/auth/draft-preview";
import { getMemberSession } from "@/lib/auth/member-jwt";
import {
  getEventBySlug,
  getMemberEventRegistration,
  getPublishedEvents,
  getRenamedEventSlug,
} from "@/lib/data/repository";
import type { ClubEvent, EventRegistration } from "@/lib/types/domain";
import {
  canRegisterNow,
  formatIst,
  getRegistrationState,
  toEventCard,
} from "@/lib/utilities/event-time";
import { overallStatus } from "@/lib/utilities/registration-status";
import { siteUrl } from "@/lib/utilities/site-url";

export const dynamic = "force-dynamic";

const getPublicEvent = cache((slug: string) => getEventBySlug(slug));

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const event = await getPublicEvent((await params).slug);
  if (!event) return { title: "Event", robots: { index: false } };
  const title = event.seo_title || event.title;
  const description = event.seo_description || event.summary;
  const url = `/events/${event.slug}`;
  const images = [{ url: event.cover_image, alt: event.cover_alt || event.title }];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: "article", title, description, url, images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

/** Lets search engines show the date and place of the event. */
function eventJsonLd(event: ClubEvent): string {
  const base = siteUrl();
  const url = `${base}/events/${event.slug}`;
  const mode = { in_person: "Offline", online: "Online", hybrid: "Mixed" }[
    event.mode ?? "in_person"
  ];
  const place = {
    "@type": "Place",
    name: event.venue,
    address: event.venue_address || "Vishnu Institute of Technology, Bhimavaram, Andhra Pradesh",
  };
  const online = { "@type": "VirtualLocation", url };
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "Event",
    name: event.title,
    description: event.summary,
    startDate: event.starts_at,
    endDate: event.ends_at ?? undefined,
    eventAttendanceMode: `https://schema.org/${mode}EventAttendanceMode`,
    location: event.mode === "online" ? online : event.mode === "hybrid" ? [place, online] : place,
    image: [new URL(event.cover_image, base).href],
    url,
    organizer: { "@type": "Organization", name: "BUILD CLUB", url: base },
  }).replace(/</g, "\\u003c");
}

function JoinOnline({ event }: { event: ClubEvent }) {
  return (
    <div className="flex flex-col items-start gap-gutter-sm">
      <p className="font-body text-body-md text-on-surface-variant">
        {event.mode === "hybrid" ? "You can also join online." : "This event takes place online."}
      </p>
      <ButtonLink href={event.meeting_url!} external>
        Join online
        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
      </ButtonLink>
    </div>
  );
}

/** Teams register on a page of their own: the steps need more room than this panel has. */
function TeamPanelAction({
  event,
  existing,
  open,
}: {
  event: ClubEvent;
  existing: EventRegistration | null;
  open: boolean;
}) {
  const href = `/events/${event.slug}/register`;
  if (existing) {
    const status = overallStatus(existing);
    return (
      <>
        <p className="flex flex-wrap items-center gap-gutter-sm font-body text-body-md text-on-surface">
          {existing.team_name} <Badge variant={status.variant}>{status.label}</Badge>
        </p>
        <ButtonLink href={href} variant="secondary">
          View your registration
        </ButtonLink>
      </>
    );
  }
  return open ? (
    <>
      <p className="font-body text-body-md text-on-surface-variant">
        One member, the team leader, registers the whole team.
        {event.payment_enabled && " You pay the fee online as the last step."}
      </p>
      <ButtonLink href={href}>Register your team</ButtonLink>
    </>
  ) : (
    <p className="font-body text-body-md text-on-surface-variant">
      Registration is closed. Already registered?{" "}
      <Link href={href} className="text-secondary underline underline-offset-4">
        See your status
      </Link>
      .
    </p>
  );
}

function RegistrationPanel({
  event,
  existing,
}: {
  event: ClubEvent;
  existing: EventRegistration | null;
}) {
  const state = getRegistrationState(event);
  const heading = (text: string) => (
    <h2 className="font-headline text-headline-sm text-on-surface">{text}</h2>
  );
  const canJoin = event.mode !== "in_person" && Boolean(event.meeting_url);

  if (state === "off") {
    return (
      <>
        {heading("No registration needed")}
        <p className="font-body text-body-md text-on-surface-variant">
          {event.registration_instructions || "Come along on the day."}
        </p>
        {canJoin && <JoinOnline event={event} />}
      </>
    );
  }

  const opensAt = state === "not_open" ? event.registration_opens_at : null;
  const closesAt = canRegisterNow(state) ? event.registration_closes_at : null;
  const capacity = event.capacity ?? 0;
  const isTeamEvent = Boolean(event.team_enabled) && !event.registration_url;

  return (
    <>
      {heading(state === "not_open" ? "Registration opens soon" : "Register")}
      {!event.registration_url && capacity > 0 && (
        <div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-container-low">
            <div
              className="h-full bg-secondary"
              style={{ width: `${Math.min(100, (event.registered_count / capacity) * 100)}%` }}
            />
          </div>
          <p className="mt-gutter-xs font-body text-body-sm text-on-surface-variant tabular-nums">
            {event.registered_count} of {capacity} {isTeamEvent ? "teams confirmed" : "seats filled"}
          </p>
        </div>
      )}
      {closesAt && (
        <p className="font-body text-body-sm text-on-surface-variant">
          Register before {formatIst(closesAt)}.
        </p>
      )}
      {event.registration_instructions && (
        <p className="whitespace-pre-line font-body text-body-md text-on-surface-variant">
          {event.registration_instructions}
        </p>
      )}
      {canJoin && existing?.status === "confirmed" && <JoinOnline event={event} />}
      {canJoin && existing?.status !== "confirmed" && (
        <p className="font-body text-body-sm text-on-surface-variant">
          The link to join online appears here once your registration is confirmed.
        </p>
      )}
      {opensAt ? (
        <p className="font-body text-body-md text-on-surface">
          You can register from {formatIst(opensAt)}.
        </p>
      ) : state === "not_open" && !existing ? (
        <p className="font-body text-body-md text-on-surface-variant">
          The club will announce when you can register.
        </p>
      ) : event.registration_url && canRegisterNow(state) ? (
        <ButtonLink href={event.registration_url} external>
          Open registration page
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </ButtonLink>
      ) : isTeamEvent ? (
        <TeamPanelAction event={event} existing={existing} open={canRegisterNow(state)} />
      ) : (
        <EventRegistrationForm
          eventId={event.id}
          eventTitle={event.title}
          registrationStatus={
            canRegisterNow(state) ? event.registration_status : state === "full" ? "full" : "closed"
          }
          customFields={event.custom_fields ?? []}
          existingRegistration={existing}
        />
      )}
    </>
  );
}

export default async function EventDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const [published, member] = await Promise.all([getPublicEvent(slug), getMemberSession()]);
  const event =
    published ?? ((await canPreviewDrafts("events")) ? await getEventBySlug(slug, true) : null);
  if (!event) {
    const renamed = await getRenamedEventSlug(slug);
    if (renamed) permanentRedirect(`/events/${renamed}`);
    notFound();
  }

  const [existing, all] = await Promise.all([
    member ? getMemberEventRegistration(event.id, member.email) : null,
    getPublishedEvents(),
  ]);
  const isPast = event.status === "past";
  const canRegister =
    !event.registration_url && !existing && canRegisterNow(getRegistrationState(event));
  const action = canRegister
    ? event.team_enabled
      ? { href: `/events/${event.slug}/register`, label: "Register your team" }
      : { href: "#register", label: "Register" }
    : undefined;
  const others = all.filter((e) => e.id !== event.id);
  const related = [
    ...others.filter((e) => e.category === event.category),
    ...others.filter((e) => e.category !== event.category),
  ]
    .slice(0, 3)
    .map(toEventCard);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />
      {!published && <DraftPreviewBanner />}

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <EventStory
          event={event}
          related={related}
          action={action}
          registration={
            isPast ? (
              existing && (
                <p className="flex flex-wrap items-center gap-gutter-sm font-body text-body-sm text-on-surface-variant">
                  Your registration <Badge>{overallStatus(existing).label}</Badge>
                </p>
              )
            ) : (
              <RegistrationPanel event={event} existing={existing} />
            )
          }
        />
        {event.starts_at && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: eventJsonLd(event) }}
          />
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
