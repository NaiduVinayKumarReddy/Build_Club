import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { toEventCard } from "@/lib/utilities/event-time";
import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedEvents,
  getPublishedProjects,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Activities — The Engineering Workshop",
  description:
    "Explore BUILD CLUB hands-on workshops, team build sprints, prototype jams, and open lab hours.",
  alternates: { canonical: "/activities" },
};

export default async function ActivitiesPage() {
  const settings = await getClubSettings();
  const sections = resolveSectionVisibility(settings);
  const [[projects, events], cmsComponents] = await Promise.all([
    sections.activities
      ? Promise.all([getPublishedProjects(), getPublishedEvents()])
      : Promise.resolve([[], []]),
    getVisibleCmsComponents("activities"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageBanner
          eyebrow="OUR WORKSHOP"
          title="Workshop Activities"
          description={
            sections.activities
              ? "Select any track below to see the tools we use, what you'll learn, and active student projects."
              : "Hands-on engineering tracks and workshop activity details will be updated shortly."
          }
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg py-section-sm md:py-section-md">
            {sections.activities ? (
              <ActivitiesClient projects={projects} events={events.map(toEventCard)} />
            ) : (
              <ComingSoonPanel
                title="Workshop activities are coming soon."
                description="We are planning hardware workshops, robotics sessions, and open lab hours with our student team."
                ctaHref="/join"
                ctaLabel="Join Build Club"
                secondaryHref="/about"
                secondaryLabel="About the Club"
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
