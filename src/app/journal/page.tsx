import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { JournalClient } from "@/components/blog/JournalClient";
import { getPublishedAnnouncements, getPublishedBlogPosts } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Journal — The Engineering Logbook",
  description:
    "Technical writeups, build logs, announcements, and community engineering stories from BUILD CLUB.",
};

export default async function JournalPage() {
  const [posts, announcements] = await Promise.all([
    getPublishedBlogPosts(),
    getPublishedAnnouncements(),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <ReadingProgress />
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="ENGINEERING JOURNAL"
          title="Build logs, hardware notes &amp; studio dispatches."
          description="Technical write-ups, teardown notes, post-mortems, and studio bulletins written by student builders."
          rightSlot={
            <TiltCard className="overflow-hidden" maxTilt={4}>
              <div className="relative h-64 w-full sm:h-72">
                <CinematicImage
                  src="/images/journal-hero-logbook.webp"
                  alt="Engineering hardcover logbook with calipers and schematic drawings under a warm copper lamp"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian/60 via-transparent to-transparent" />
              </div>
            </TiltCard>
          }
        />

        <section className="py-[clamp(48px,7vw,96px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <JournalClient posts={posts} announcements={announcements} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
