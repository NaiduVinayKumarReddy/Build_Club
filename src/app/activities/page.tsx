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
    "Interactive technical exhibition of BUILD CLUB learning clinics, studio build cycles, prototype challenges, and open lab sessions.",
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
          eyebrow="WORKSHOP EXHIBITION // ACTIVITIES"
          serial="TRK // 01–06"
          title="Six active tracks inside the engineering workshop."
          description="Select any workshop discipline below to inspect its tooling, bench cadence, output deliverables, and connected student builds."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <ActivitiesClient projects={projects} events={events} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
