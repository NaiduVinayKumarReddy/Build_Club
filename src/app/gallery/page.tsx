import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedGallery,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gallery — BUILD CLUB",
  description: "Photos from BUILD CLUB build nights, hardware projects, and workshops.",
};

export default async function GalleryPage() {
  const settings = await getClubSettings();
  const sections = resolveSectionVisibility(settings);
  const [items, cmsComponents] = await Promise.all([
    sections.gallery ? getPublishedGallery() : Promise.resolve([]),
    getVisibleCmsComponents("gallery"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="GALLERY"
          title="Inside the Workshop"
          description={
            sections.gallery
              ? "Photos from build nights, circuit workshops, robotics testing, and student demos."
              : "Photos from workshops, electronics sessions, and student builds will be added soon."
          }
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="py-[clamp(24px,3vw,40px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {sections.gallery ? (
              <GalleryClient items={items} />
            ) : (
              <ComingSoonPanel
                eyebrow="GALLERY COMING SOON"
                title="Workshop photos will be added soon."
                description="Photos from upcoming build sessions, soldering classes, and hardware demos will appear here once sessions start."
                ctaHref="/join"
                ctaLabel="Join Build Club"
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
