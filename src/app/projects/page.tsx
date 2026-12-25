import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ProjectsClient } from "@/components/projects/ProjectsClient";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedProjects,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Projects — Our Projects",
  description:
    "Student hardware, robotics, IoT, creative technology, and software projects built at BUILD CLUB.",
};

export default async function ProjectsPage() {
  const settings = await getClubSettings();
  const sections = resolveSectionVisibility(settings);
  const [projects, cmsComponents] = await Promise.all([
    sections.projects ? getPublishedProjects() : Promise.resolve([]),
    getVisibleCmsComponents("projects"),
  ]);

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="OUR PROJECTS"
          title="Hardware, Robotics &amp; Software Built on Campus."
          description={
            sections.projects
              ? "Every project here was designed, wired, programmed, and tested by students inside BUILD CLUB."
              : "Verified student hardware, robotics, IoT, and software builds will be published here shortly."
          }
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="py-[clamp(24px,3vw,40px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {sections.projects ? (
              <ProjectsClient projects={projects} />
            ) : (
              <ComingSoonPanel
                eyebrow="PROJECTS COMING SOON"
                title="Student project builds are coming soon."
                description="Photos, build notes, and live demos from upcoming student projects will be posted here soon."
                ctaHref="/join"
                ctaLabel="Join to build"
                secondaryHref="/about"
                secondaryLabel="What Guides Us"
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
