import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ActivitiesClient } from "@/components/activities/ActivitiesClient";
import { getPublishedEvents, getPublishedProjects } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Activities — The Engineering Workshop",
  description:
    "Explore BUILD CLUB hands-on workshops, team build sprints, prototype jams, and open lab hours.",
};

export default async function ActivitiesPage() {
  const [projects, events] = await Promise.all([
    getPublishedProjects(),
    getPublishedEvents(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
          <PageBanner
          eyebrow="OUR WORKSHOP"
          title="Six active tracks inside the engineering workshop."
          description="Select any track below to see the tools we use, what you'll learn, and active student projects."
        />

        <section className="py-10 lg:py-12">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <ActivitiesClient projects={projects} events={events} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
