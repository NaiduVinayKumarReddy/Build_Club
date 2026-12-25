import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import { CLUB_SECTIONS_READY } from "@/lib/data/launch-mode";
import { getPublishedEvents, getPublishedProjects } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Activities — The Engineering Workshop",
  description:
    "Explore BUILD CLUB hands-on workshops, team build sprints, prototype jams, and open lab hours.",
};

export default async function ActivitiesPage() {
  const [projects, events] = CLUB_SECTIONS_READY.activities
    ? await Promise.all([getPublishedProjects(), getPublishedEvents()])
    : [[], []];

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="OUR WORKSHOP"
          title="Workshop Activities"
          description={
            CLUB_SECTIONS_READY.activities
              ? "Select any track below to see the tools we use, what you'll learn, and active student projects."
              : "Hands-on engineering tracks and workshop activity details will be updated shortly."
          }
        />

        <section className="py-10 lg:py-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            {CLUB_SECTIONS_READY.activities ? (
              <ActivitiesClient projects={projects} events={events} />
            ) : (
              <ComingSoonPanel
                eyebrow="ACTIVITIES COMING SOON"
                title="Club activities & learning tracks are coming soon."
                description="We are finalizing our hardware workshops, robotics sprints, and open lab schedule with student leads and faculty mentors."
                ctaHref="/join"
                ctaLabel="Join Build Club"
                secondaryHref="/about"
                secondaryLabel="About the Club"
              />
            )}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
