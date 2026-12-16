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
          eyebrow="STUDIO BULLETINS"
          title="Studio Notices &amp; Workbench Schedules"
          description="Priority announcements, cohort intake calls, and open workbench schedules."
        />

        <section className="py-[clamp(48px,7vw,96px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <AnnouncementsClient items={announcements} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
