import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { JournalClient } from "@/components/blog/JournalClient";
import { getPublishedAnnouncements, getPublishedBlogPosts } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Journal — The Engineering Logbook",
  description:
    "Technical writeups, build logs, announcements, and community engineering stories from BUILD CLUB VIT Bhimavaram.",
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
          eyebrow="ENGINEERING LOGBOOK // JOURNAL"
          serial={`LOG // ${String(posts.length).padStart(2, "0")} ARTICLES`}
          title="Build logs, hardware notes & studio dispatches."
          description="Honest technical stories, post-mortems, and engineering bulletins written by student builders at Vishnu Institute of Technology."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <JournalClient posts={posts} announcements={announcements} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
