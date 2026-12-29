import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import { DEFAULT_GALLERY } from "@/lib/data/editorial-photos";
import {
  getClubSettings,
  getPublishedGallery,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gallery",
  description: "Photos from BUILD CLUB build nights, hardware projects, and workshops.",
  alternates: { canonical: "/gallery" },
};

export default async function GalleryPage() {
  const settings = await getClubSettings();
  const sections = resolveSectionVisibility(settings);
  const [items, cmsComponents] = await Promise.all([
    sections.gallery ? getPublishedGallery() : Promise.resolve([]),
    getVisibleCmsComponents("gallery"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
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

        <section className="bg-surface">
          <div className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg py-section-sm md:py-section-md">
            {sections.gallery ? (
              <GalleryClient items={items.length > 0 ? items : DEFAULT_GALLERY} />
            ) : (
              <ComingSoonPanel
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
