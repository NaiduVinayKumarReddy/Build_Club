import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TeamDirectory } from "@/components/team/TeamDirectory";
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
  title: "Our Team",
  description:
    "Faculty coordinators, student leads, technical leads, design and operations coordinators of BUILD CLUB.",
  alternates: { canonical: "/team" },
};

export default async function TeamPage() {
  const [settings, cmsComponents] = await Promise.all([
    getClubSettings(),
    getVisibleCmsComponents("team"),
  ]);
  const sections = resolveSectionVisibility(settings);

  if (!sections.team) {
    return (
      <div className="flex min-h-screen flex-col bg-surface text-on-surface">
        <SiteHeader />

        <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
          <PageBanner
            eyebrow="OUR TEAM"
            title="Meet Our Team."
            description="Student leads, faculty mentors, and workshop coordinators will be listed here soon."
          />

          <CmsSlotRenderer components={cmsComponents} slot="top" />

          <section className="bg-surface">
            <div className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg py-section-sm md:py-section-md">
              <ComingSoonPanel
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
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageBanner
          eyebrow="OUR TEAM"
          title="Meet Our Team."
          description="Faculty mentors, student leads, core builders, and workshop coordinators guiding BUILD CLUB."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg py-section-sm md:py-section-md">
            {members.length === 0 ? (
              <ComingSoonPanel
                title="No team members published yet."
                description="Profiles of our faculty mentors, student leads and builders will appear here soon."
                ctaHref="/join"
                ctaLabel="Apply to Join"
                secondaryHref="/contact"
                secondaryLabel="Contact Us"
              />
            ) : (
              <TeamDirectory members={members} />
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
