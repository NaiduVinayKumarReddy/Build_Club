import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TeamCastClient } from "@/components/team/TeamCastClient";
import { ButtonLink } from "@/components/ui/Button";
import { getPublishedTeam } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Our Team — BUILD CLUB",
  description:
    "Faculty coordinator, student leads, technical leads, design and operations coordinators of BUILD CLUB.",
};

export default async function TeamPage() {
  const members = await getPublishedTeam();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="OUR TEAM // PEOPLE BEHIND THE BUILDS"
          title="Meet Our Team."
          description="Faculty coordinator, student leads, and working group coordinators guiding BUILD CLUB."
        />

        <section className="py-[clamp(36px,4.5vw,64px)]">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-10 px-[clamp(16px,4vw,48px)]">
            <TeamCastClient members={members} />

            <div className="glass-metal hud-corners flex flex-wrap items-center justify-between gap-4 rounded-lg p-6 sm:p-8">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-secondary">
                  WORKING GROUPS
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                  Want to help mentor a project or lead a workshop?
                </h2>
              </div>
              <ButtonLink href="/join" variant="primary">
                JOIN BUILD CLUB
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
