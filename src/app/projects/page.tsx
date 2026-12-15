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
          eyebrow="BUILD ARCHIVE // PROTOTYPES & SYSTEMS"
          serial={`PRJ // ${String(projects.length).padStart(2, "0")} VERIFIED`}
          title="Hardware, Robotics & Software Shipped on Campus."
          description="Every artifact documented here was conceived, wired, programmed, and tested inside BUILD CLUB at Vishnu Institute of Technology."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8">
            <ProjectsClient projects={projects} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
