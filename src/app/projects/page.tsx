import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ProjectsClient } from "@/components/projects/ProjectsClient";
import { getPublishedProjects } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Projects — The Build Archive",
  description:
    "Curated archive of student hardware, robotics, IoT, creative technology, and software systems built at BUILD CLUB.",
};

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="BUILD ARCHIVE"
          title="Hardware, Robotics &amp; Software Shipped on Campus."
          description="Every artifact documented here was conceived, wired, programmed, and tested inside BUILD CLUB."
        />

        <section className="py-[clamp(48px,7vw,96px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <ProjectsClient projects={projects} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
