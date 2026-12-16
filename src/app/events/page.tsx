import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { EventsClient } from "@/components/events/EventsClient";
import { getPublishedEvents } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events & Workshops",
  description:
    "Explore workshops, build jams, open lab sessions, and available seats at BUILD CLUB, Vishnu Institute of Technology.",
};

export default async function EventsPage() {
  const events = await getPublishedEvents();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="EVENTS & REGISTRATIONS"
          title="Workshops, Jams & Open Lab Sessions"
          description="Browse upcoming events, check available seats, and register online."
        />

        <section className="py-[clamp(36px,4.5vw,64px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <EventsClient events={events} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
