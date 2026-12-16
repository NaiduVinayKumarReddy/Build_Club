import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ProjectsClient } from "@/components/projects/ProjectsClient";
import { getPublishedProjects } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Projects — Our Projects",
  description:
    "Student hardware, robotics, IoT, creative technology, and software projects built at BUILD CLUB.",
};

export default async function ProjectsPage() {
  const projects = await getPublishedProjects();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="OUR PROJECTS"
          title="Hardware, Robotics &amp; Software Built on Campus."
          description="Every project here was designed, wired, programmed, and tested by students inside BUILD CLUB."
        />

        <section className="py-[clamp(36px,4.5vw,64px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <ProjectsClient projects={projects} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
