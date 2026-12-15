import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { EventsClient } from "@/components/events/EventsClient";
import { getPublishedEvents } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events Control Room",
  description:
    "Explore workshops, build jams, open lab nights, and registration availability at BUILD CLUB, Vishnu Institute of Technology.",
};

export default async function EventsPage() {
  const events = await getPublishedEvents();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="CONTROL ROOM // EVENTS & REGISTRATIONS"
          serial={`EVT // ${String(events.length).padStart(2, "0")} LOGGED`}
          title="Workshops, Jams & Open Lab Sprints"
          description="Browse upcoming sessions, inspect live seat telemetry, and reserve your workbench slot at Vishnu Institute of Technology."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <EventsClient events={events} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
