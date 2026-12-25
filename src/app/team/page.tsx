import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TeamCastClient } from "@/components/team/TeamCastClient";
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

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="OUR TEAM"
          title="Meet Our Team."
          description="Faculty mentors, student leads, and workshop coordinators guiding BUILD CLUB."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="scroll-mt-24 py-[clamp(28px,4vw,52px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            {members.length === 0 ? (
              <ComingSoonPanel
                eyebrow="TEAM DIRECTORY"
                title="No team members published yet."
                description="Coordinators can add and publish faculty advisors, leads, and builders from the Admin CMS."
                ctaHref="/join"
                ctaLabel="Apply to Join"
                secondaryHref="/contact"
                secondaryLabel="Contact Us"
              />
            ) : (
              <TeamCastClient members={members} />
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
