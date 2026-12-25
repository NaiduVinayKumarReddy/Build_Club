import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { EventsClient } from "@/components/events/EventsClient";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedEvents,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Events & Workshops",
  description:
    "Explore workshops, build jams, open lab sessions, and available seats at BUILD CLUB, Vishnu Institute of Technology.",
};

export default async function EventsPage() {
  const settings = await getClubSettings();
  const sections = resolveSectionVisibility(settings);
  const [events, cmsComponents] = await Promise.all([
    sections.events ? getPublishedEvents() : Promise.resolve([]),
    getVisibleCmsComponents("events"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="EVENTS & REGISTRATIONS"
          title="Workshops, Jams & Open Lab Sessions"
          description={
            sections.events
              ? "Browse upcoming events, check open seats, and register online."
              : "Upcoming workshop dates, schedules, and online registration will be shared soon."
          }
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="py-[clamp(24px,3vw,40px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {sections.events ? (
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

        <CmsSlotRenderer components={cmsComponents} slot="middle" />
        <CmsSlotRenderer components={cmsComponents} slot="bottom" />
      </main>

      <SiteFooter />
    </div>
  );
}
