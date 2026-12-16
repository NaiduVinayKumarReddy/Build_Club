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
          eyebrow="ANNOUNCEMENTS"
          title="Club Notices &amp; Workshop Schedules"
          description="Latest updates, membership openings, and open workshop schedules."
        />

        <section className="py-[clamp(36px,4.5vw,64px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <AnnouncementsClient items={announcements} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
