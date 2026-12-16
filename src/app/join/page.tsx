import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { MembershipForm } from "@/components/forms/MembershipForm";
import { getClubSettings } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Join Us — Enter the Workshop",
  description:
    "Apply to join BUILD CLUB — The Makers' Studio.",
};

export default async function JoinPage() {
  const settings = await getClubSettings();
  const cohortText = /\[Placeholder:/i.test(settings.membership_cohort_label)
    ? "Current semester cohort intake"
    : settings.membership_cohort_label;

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="MEMBERSHIP"
          title="Step onto the workshop floor."
          description="Open to students across every engineering branch and year. Curiosity and willingness to build matter more than prior awards."
        />

        <section className="relative overflow-hidden py-[clamp(48px,7vw,96px)]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-20">
            <CinematicImage
              src="/images/og-forge-film.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-obsidian via-obsidian/80 to-obsidian" />
          </div>

          <div className="relative z-10 mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <div className="flex flex-col gap-6 lg:col-span-4">
              <TiltCard className="p-6" maxTilt={3.5}>
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  WHO CAN APPLY
                </span>
                <h2 className="mt-1 font-display text-xl font-bold text-soft-white">
                  Open to All Student Builders
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-titanium">
                  <li>• 1st through 4th year students across all branches</li>
                  <li>• Builders curious about robotics, IoT, software, or design</li>
                  <li>• First-time tinkerers ready to learn alongside peer mentors</li>
                </ul>
              </TiltCard>

              <TiltCard className="p-6" maxTilt={3.5}>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">
                  ACTIVE COHORT
                </span>
                <p className="mt-1 font-display text-xl font-bold text-soft-white">
                  {cohortText}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                  Applications are reviewed by student leads weekly. Shortlisted applicants
                  are invited to an informal bench conversation inside the studio.
                </p>
              </TiltCard>
            </div>

            <div className="glass-metal hud-corners rounded-lg p-6 sm:p-8 lg:col-span-8">
              <div className="mb-6 border-b border-border pb-4">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  APPLICATION DOSSIER
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                  Membership Application
                </h2>
              </div>
              <MembershipForm membershipOpen={settings.membership_open} />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
