import React from "react";
import fs from "node:fs";
import path from "node:path";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TeamCastClient } from "@/components/team/TeamCastClient";
import { TeamMeshSection } from "@/components/team/mesh/TeamMeshSection";
import { TeamSemanticList } from "@/components/team/mesh/TeamSemanticList";
import { TeamMobileLoader } from "@/components/team/mobile/TeamMobileLoader";
import type { MeshNetworkData, MeshTeamMember } from "@/components/team/mesh/team-mesh-types";
import { getPublishedTeam } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our Team — BUILD CLUB",
  description:
    "Faculty coordinator, student leads, technical leads, design and operations coordinators of BUILD CLUB.",
};

export default async function TeamPage() {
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

      <main className="flex-1">
        {/* Mobile/Tablet (<1024px) Circuit Spine Experience */}
        <div className="block lg:hidden">
          <TeamMobileLoader members={meshMembers} />
        </div>

        {/* Desktop (>=1024px) Pixel-Identical Untouched Experience */}
        <div className="hidden lg:block">
          <PageBanner
            eyebrow="OUR TEAM // PEOPLE BEHIND THE BUILDS"
            title="Meet Our Team."
            description="Faculty coordinator, student leads, and working group coordinators guiding BUILD CLUB."
          />

          <section className="py-[clamp(36px,4.5vw,64px)]">
            <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-[clamp(16px,4vw,48px)]">
              <div className="team-cast-carousel-only">
                <TeamCastClient members={members} />
              </div>

              <TeamMeshSection members={meshMembers} network={meshNetwork} />
              <TeamSemanticList members={meshMembers} />
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
