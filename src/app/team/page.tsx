import React from "react";
import fs from "node:fs";
import path from "node:path";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { FacultyCoordinators } from "@/components/team/FacultyCoordinators";
import { TeamCastClient } from "@/components/team/TeamCastClient";
import { TeamMeshSection } from "@/components/team/mesh/TeamMeshSection";
import { TeamSemanticList } from "@/components/team/mesh/TeamSemanticList";
import { TeamMobileLoader } from "@/components/team/mobile/TeamMobileLoader";
import type { MeshNetworkData, MeshTeamMember } from "@/components/team/mesh/team-mesh-types";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ComingSoonPanel } from "@/components/ui/ComingSoonPanel";
import {
  getClubSettings,
  getPublishedTeam,
  getVisibleCmsComponents,
  resolveSectionVisibility,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our Team — BUILD CLUB",
  description:
    "Faculty coordinators, student leads, technical leads, design and operations coordinators of BUILD CLUB.",
};

export default async function TeamPage() {
  const [settings, cmsComponents] = await Promise.all([
    getClubSettings(),
    getVisibleCmsComponents("team"),
  ]);
  const sections = resolveSectionVisibility(settings);

  if (!sections.team) {
    return (
      <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
        <SiteHeader />

        <main id="main-content" tabIndex={-1} className="flex-1">
          <PageBanner
            eyebrow="OUR TEAM"
            title="Meet Our Team."
            description="Student leads, faculty mentors, and workshop coordinators will be listed here soon."
          />

          <CmsSlotRenderer components={cmsComponents} slot="top" />

          <section className="py-[clamp(24px,3vw,40px)]">
            <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
              <ComingSoonPanel
                eyebrow="TEAM COMING SOON"
                title="Team members & mentors will be shared soon."
                description="We are updating the list of student leads, mentors, and team members. Want to join us?"
                ctaHref="/join"
                ctaLabel="Apply to Join"
                secondaryHref="/contact"
                secondaryLabel="Contact Us"
              />
            </div>
          </section>

          <CmsSlotRenderer components={cmsComponents} slot="middle" />
          <CmsSlotRenderer components={cmsComponents} slot="bottom" />
        </main>

        <SiteFooter />
      </div>
    );
  }

  const members = await getPublishedTeam();
  const meshMembers = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data", "team.json"), "utf8")
  ) as MeshTeamMember[];
  const meshNetwork = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), "data", "team-network.json"), "utf8")
  ) as MeshNetworkData;

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <CmsSlotRenderer components={cmsComponents} slot="top" />

        {/* Mobile/Tablet (<1024px) Faculty Coordinators + 3D Scene Experience */}
        <div className="block lg:hidden">
          <div className="border-b border-border bg-surface-secondary px-4 py-6">
            <FacultyCoordinators />
          </div>
          <TeamMobileLoader members={meshMembers} />
        </div>

        {/* Desktop (>=1024px) Untouched Team Layout + Faculty Coordinators Above Members */}
        <div className="hidden lg:block">
          <PageBanner
            eyebrow="Our Team"
            title="Meet Our Team."
            description="Faculty mentors, student leads, and coordinators guiding BUILD CLUB."
          />

          <section className="py-[clamp(48px,6vw,72px)]">
            <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-[clamp(16px,4vw,48px)]">
              <FacultyCoordinators />

              <div className="team-cast-carousel-only">
                <TeamCastClient members={members} />
              </div>

              <TeamMeshSection members={meshMembers} network={meshNetwork} />
              <TeamSemanticList members={meshMembers} />
            </div>
          </section>
        </div>

        <CmsSlotRenderer components={cmsComponents} slot="middle" />
        <CmsSlotRenderer components={cmsComponents} slot="bottom" />
      </main>

      <SiteFooter />
    </div>
  );
}
