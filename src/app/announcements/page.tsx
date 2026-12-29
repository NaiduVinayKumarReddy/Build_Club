import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { AnnouncementsClient } from "@/components/announcements/AnnouncementsClient";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedAnnouncements,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Announcements & Bulletins",
  description:
    "Official announcements, intake updates, lab schedules, and showcase calls from BUILD CLUB.",
  alternates: { canonical: "/announcements" },
};

export default async function AnnouncementsPage() {
  const settings = await getClubSettings();
  const sections = resolveSectionVisibility(settings);
  const [announcements, cmsComponents] = await Promise.all([
    sections.announcements ? getPublishedAnnouncements() : Promise.resolve([]),
    getVisibleCmsComponents("announcements"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageBanner
          eyebrow="ANNOUNCEMENTS"
          title="Club Notices &amp; Workshop Schedules"
          description={
            sections.announcements
              ? "Latest updates, membership openings, and open workshop schedules."
              : "Official club notices, cohort announcements, and workbench hours will be updated shortly."
          }
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg py-section-sm md:py-section-md">
            {sections.announcements ? (
              <AnnouncementsClient items={announcements} />
            ) : (
              <ComingSoonPanel
                title="Announcements will be posted soon."
                description="Orientation dates, batch openings, and open workshop timings will be shared here soon."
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
