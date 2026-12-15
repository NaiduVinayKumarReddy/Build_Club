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
          eyebrow="SCENE // THE CAST"
          serial={`CAST // ${String(members.length).padStart(2, "0")} PROFILES`}
          title="The builders stepping into the spotlight."
          description="Authentic member names, verified portraits, and links are maintained through the Admin Team directory before launch. Drag, scroll, or use arrow keys to rotate the orbit ring."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto flex max-w-[1440px] flex-col gap-14 px-4 sm:px-6 lg:px-8">
            <TeamCastClient members={members} />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-concrete-ink/20 bg-concrete p-6 text-concrete-ink sm:p-8">
              <div>
                <span className="font-mono text-xs font-semibold uppercase tracking-widest text-concrete-muted">
                  OPEN CALL // WORKING GROUPS
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold">
                  Want to mentor a sprint or coordinate a lab bench?
                </h2>
              </div>
              <ButtonLink href="/join" variant="concrete">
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
