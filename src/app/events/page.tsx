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

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="EVENTS & REGISTRATIONS"
          title="Workshops, Jams & Open Lab Sessions"
          description={
            CLUB_SECTIONS_READY.events
              ? "Browse upcoming events, check open seats, and register online."
              : "Upcoming workshop dates, schedules, and online registration will be shared soon."
          }
        />

        <section className="py-[clamp(24px,3vw,40px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {CLUB_SECTIONS_READY.events ? (
              <EventsClient events={events} />
            ) : (
              <ComingSoonPanel
                eyebrow="EVENTS COMING SOON"
                title="Event dates will be shared soon."
                description="Our team is planning upcoming hands-on workshops, build days, and open lab hours."
                ctaHref="/join"
                ctaLabel="Join Build Club"
                secondaryHref="/contact"
                secondaryLabel="Contact Us"
              />
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
