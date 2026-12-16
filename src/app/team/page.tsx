import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TeamCastClient } from "@/components/team/TeamCastClient";
import { ButtonLink } from "@/components/ui/Button";
import { getPublishedTeam } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "The Cast — Team Directory",
  description:
    "Faculty coordinator, student leadership, technical leads, design and operations working groups of BUILD CLUB.",
};

export default async function TeamPage() {
  const members = await getPublishedTeam();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="THE CAST // PEOPLE BEHIND THE BUILDS"
          title="The builders stepping into the spotlight."
          description="Faculty coordinator, student leadership, technical leads, and studio operations guiding BUILD CLUB."
        />

        <section className="py-[clamp(48px,7vw,96px)]">
          <div className="mx-auto flex max-w-[1360px] flex-col gap-14 px-[clamp(16px,4vw,48px)]">
            <TeamCastClient members={members} />

            <div className="glass-metal hud-corners flex flex-wrap items-center justify-between gap-4 rounded-lg p-6 sm:p-8">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-secondary">
                  WORKING GROUPS
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                  Want to mentor a sprint or guide a lab bench?
                </h2>
              </div>
              <ButtonLink href="/join" variant="primary">
                APPLY TO JOIN
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
