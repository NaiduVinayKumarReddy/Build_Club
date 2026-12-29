import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftPreviewBanner } from "@/components/site/DraftPreviewBanner";
import { canPreviewDrafts } from "@/lib/auth/draft-preview";
import { ArrowLeft, ArrowUpRight, Calendar, MapPin, Users } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { Badge } from "@/components/ui/Badge";
import { EventRegistrationForm } from "@/components/forms/EventRegistrationForm";
import { getMemberSession } from "@/lib/auth/member-jwt";
import {
  getEventBySlug,
  getMemberEventRegistration,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  if (!event) return { title: "Event", robots: { index: false } };
  return {
    title: event.title,
    description: event.summary,
    openGraph: { title: event.title, description: event.summary, images: [event.cover_image] },
  };
}

export default async function EventDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [published, member] = await Promise.all([getEventBySlug(slug), getMemberSession()]);
  const event =
    published ?? ((await canPreviewDrafts("events")) ? await getEventBySlug(slug, true) : null);
  if (!event) notFound();

  const existingRegistration = member
    ? await getMemberEventRegistration(event.id, member.email)
    : null;

  const isPast = event.status === "past";
  const schedule = event.schedule ?? [];
  const requirements = event.requirements ?? [];
  const seatPercent = Math.min(
    100,
    Math.round((event.registered_count / Math.max(1, event.capacity)) * 100)
  );

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />
      {!event.is_published && <DraftPreviewBanner />}

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <section className="border-b border-soft-border bg-mist-mint py-section-sm md:py-section-md">
          <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-gutter-md md:px-gutter-lg">
            <Link
              href="/events"
              className="inline-flex w-fit items-center gap-1.5 font-label text-label-lg text-accent-secondary hover:underline"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to events</span>
            </Link>

            <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
              <div className="flex flex-col gap-4 lg:col-span-7">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Badge
                    variant={
                      event.registration_status === "open"
                        ? "success"
                        : event.registration_status === "closing_soon"
                        ? "warning"
                        : "error"
                    }
                  >
                    {event.registration_status.replace("_", " ")}
                  </Badge>
                  <Badge variant="secondary">{event.category}</Badge>
                </div>

                <h1 className="max-w-4xl text-balance font-display text-display-md-mobile text-on-surface md:text-display-md">
                  {event.title}
                </h1>
                <p className="text-base leading-relaxed text-titanium">{event.summary}</p>

                <div className="grid grid-cols-1 gap-4 border-t border-border pt-4 sm:grid-cols-3">
                  <div className="flex items-start gap-2">
                    <Calendar className="mt-0.5 h-4 w-4 text-accent-text" aria-hidden="true" />
                    <div>
                      <span className="block font-mono text-mono-sm uppercase text-outline">
                        DATE
                      </span>
                      <span className="font-body text-body-md text-on-surface">
                        {event.event_date_label}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-4 w-4 text-accent-secondary" aria-hidden="true" />
                    <div>
                      <span className="block font-mono text-mono-sm uppercase text-outline">
                        VENUE
                      </span>
                      <span className="font-body text-body-md text-on-surface">{event.venue}</span>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <Users className="mt-0.5 h-4 w-4 text-accent-text" aria-hidden="true" />
                    <div>
                      <span className="block font-mono text-mono-sm uppercase text-outline">
                        CAPACITY
                      </span>
                      <span className="font-body text-body-md text-on-surface tabular-nums">
                        {event.registered_count} / {event.capacity} Seats
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="relative h-64 overflow-hidden rounded-md border border-border bg-surface sm:h-80 lg:col-span-5">
                <CinematicImage
                  src={event.cover_image}
                  alt={event.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="py-12 lg:py-16">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-gutter-md md:px-gutter-lg lg:grid-cols-12">
            <div className="flex flex-col gap-8 lg:col-span-7">
              <div>
                <span className="font-mono text-mono-sm uppercase text-secondary">
                  About This Event
                </span>
                <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-titanium">
                  {event.description}
                </p>
              </div>

              {schedule.length > 0 && (
                <div>
                  <span className="font-mono text-mono-sm uppercase text-secondary">
                    Event Schedule
                  </span>
                  <div className="mt-3 flex flex-col gap-3">
                    {schedule.map((slot) => (
                      <div
                        key={slot.time + slot.title}
                        className="flex flex-col gap-1 rounded border border-border bg-surface p-4 sm:flex-row sm:items-center sm:gap-6"
                      >
                        <span className="shrink-0 font-mono text-xs font-semibold text-accent-text tabular-nums sm:w-36">
                          {slot.time}
                        </span>
                        <div>
                          <h3 className="font-headline text-title-md text-on-surface">
                            {slot.title}
                          </h3>
                          <p className="text-xs text-titanium">{slot.detail}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {requirements.length > 0 && (
                <div>
                  <span className="font-mono text-mono-sm uppercase text-secondary">
                    What to Bring &amp; Who Can Join
                  </span>
                  <p className="mt-2 text-sm font-medium text-soft-white">
                    Eligibility: {event.eligibility}
                  </p>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-titanium">
                    {requirements.map((req) => (
                      <li key={req}>{req}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <aside id="register" className="lg:col-span-5">
              <div className="sticky top-24 flex flex-col gap-4 rounded-md border border-border bg-surface p-6">
                <div>
                  <span className="font-mono text-mono-sm uppercase text-secondary">
                    {isPast ? "THIS EVENT HAS ENDED" : "REGISTER NOW"}
                  </span>
                  <h2 className="mt-1 font-headline text-headline-md text-on-surface">
                    Event Registration
                  </h2>
                  <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-surface-secondary">
                    <div
                      className="h-full bg-accent-secondary transition-all"
                      style={{ width: `${seatPercent}%` }}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-xs text-titanium tabular-nums">
                    {event.registered_count} of {event.capacity} seats filled
                  </p>
                </div>

                {event.registration_url && !isPast ? (
                  <a
                    href={event.registration_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded bg-accent px-5 py-3 font-label text-label-lg text-on-accent hover:bg-accent-hover"
                  >
                    <span>Open registration page</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                ) : (
                  <EventRegistrationForm
                    eventId={event.id}
                    eventTitle={event.title}
                    registrationStatus={isPast ? "closed" : event.registration_status}
                    customFields={event.custom_fields ?? []}
                    existingRegistration={existingRegistration}
                  />
                )}
              </div>
            </aside>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
