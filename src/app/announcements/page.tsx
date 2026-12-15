import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { AnnouncementsClient } from "@/components/announcements/AnnouncementsClient";
import { getPublishedAnnouncements } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Announcements & Bulletins",
  description:
    "Official announcements, intake updates, lab schedules, and showcase calls from BUILD CLUB.",
};

export default async function AnnouncementsPage() {
  const announcements = await getPublishedAnnouncements();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="BULLETIN BOARD // ANNOUNCEMENTS"
          serial={`NOTICES // ${String(announcements.length).padStart(2, "0")} ACTIVE`}
          title="Studio Notices & Workbench Schedules"
          description="Priority announcements, cohort intake calls, and open workbench schedules at Vishnu Institute of Technology."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <AnnouncementsClient items={announcements} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
