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

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="OUR WORKSHOP"
          title="Workshop Activities"
          description={
            CLUB_SECTIONS_READY.activities
              ? "Select any track below to see the tools we use, what you'll learn, and active student projects."
              : "Hands-on engineering tracks and workshop activity details will be updated shortly."
          }
        />

        <section className="py-[clamp(24px,3vw,40px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {CLUB_SECTIONS_READY.activities ? (
              <ActivitiesClient projects={projects} events={events} />
            ) : (
              <ComingSoonPanel
                eyebrow="ACTIVITIES COMING SOON"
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
      </main>

      <SiteFooter />
    </div>
  );
}
