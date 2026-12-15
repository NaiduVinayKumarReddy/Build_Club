import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { GalleryClient } from "@/components/gallery/GalleryClient";
import { getPublishedGallery } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Gallery — The Visual Archive",
  description: "Exhibition visual archive of BUILD CLUB build sessions, hardware rigs, and workshops.",
};

export default async function GalleryPage() {
  const items = await getPublishedGallery();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="EXHIBITION // VISUAL ARCHIVE"
          serial={`ARC // ${String(items.length).padStart(2, "0")} FRAMES`}
          title="Inside the Workshop"
          description="Captured frames from late-night build jams, PCB clinics, rover calibrations, and demo sessions."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <GalleryClient items={items} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
