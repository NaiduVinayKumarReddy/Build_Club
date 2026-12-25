import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { EventsClient } from "@/components/events/EventsClient";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import { CLUB_SECTIONS_READY } from "@/lib/data/launch-mode";
import { getPublishedEvents } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events & Workshops",
  description:
    "Explore workshops, build jams, open lab sessions, and available seats at BUILD CLUB, Vishnu Institute of Technology.",
};

export default async function EventsPage() {
  const events = CLUB_SECTIONS_READY.events ? await getPublishedEvents() : [];

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="EVENTS & REGISTRATIONS"
          title="Workshops, Jams & Open Lab Sessions"
          description={
            CLUB_SECTIONS_READY.events
              ? "Browse upcoming events, check available seats, and register online."
              : "Upcoming event dates, workshop schedules, and online registrations will be updated shortly."
          }
        />

        <section className="py-[clamp(36px,4.5vw,64px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {CLUB_SECTIONS_READY.events ? (
              <EventsClient events={events} />
            ) : (
              <ComingSoonPanel
                eyebrow="EVENTS COMING SOON"
                title="Event schedule will be announced shortly."
                description="Upcoming workshops, build jams, and open lab registration windows are currently being finalized."
                ctaHref="/join"
                ctaLabel="Join Build Club"
                secondaryHref="/contact"
                secondaryLabel="Contact Organizers"
              />
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
