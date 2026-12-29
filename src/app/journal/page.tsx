import React from "react";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { JournalIndex } from "@/components/journal/JournalIndex";
import { PageBanner } from "@/components/layout/PageBanner";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedJournal,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Journal",
  description: "Build logs, lab notes and lessons learned by BUILD CLUB students.",
};

export default async function JournalPage() {
  const sections = resolveSectionVisibility(await getClubSettings());
  const [posts, cmsComponents] = await Promise.all([
    sections.journal ? getPublishedJournal() : Promise.resolve([]),
    getVisibleCmsComponents("journal"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-background text-text-primary">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="JOURNAL"
          title="What we built, what broke, what we learned."
          description="Build logs and lab notes written by the students who did the work."
        />
        <CmsSlotRenderer components={cmsComponents} slot="top" />
        <section className="py-[clamp(24px,3vw,48px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {posts.length > 0 ? (
              <JournalIndex posts={posts} />
            ) : (
              <ComingSoonPanel
                eyebrow="FIRST ENTRY PENDING"
                title="The logbook is still blank."
                description="The first build logs will be published here once projects get under way."
                ctaHref="/events"
                ctaLabel="See events"
                secondaryHref="/contact"
                secondaryLabel="Contact us"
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
