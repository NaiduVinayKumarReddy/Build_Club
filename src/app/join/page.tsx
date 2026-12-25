import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { MembershipForm } from "@/components/forms/MembershipForm";
import { getMemberSession } from "@/lib/auth/member-jwt";
import {
  getClubSettings,
  getMemberApplication,
  getVisibleCmsComponents,
} from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Join Us — BUILD CLUB",
  description:
    "Apply to join BUILD CLUB at Vishnu Institute of Technology.",
};

export default async function JoinPage() {
  const [settings, cmsComponents, member] = await Promise.all([
    getClubSettings(),
    getVisibleCmsComponents("join"),
    getMemberSession(),
  ]);
  const existingApplication = member
    ? await getMemberApplication(member.email)
    : null;
  const cohortText = /\[Placeholder:/i.test(settings.membership_cohort_label)
    ? "Current semester intake"
    : settings.membership_cohort_label;

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="JOIN US"
          title="Join the BUILD CLUB Workshop."
          description="Open to students from every branch and year. Being curious and ready to build matters more than past experience."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="relative overflow-hidden py-[clamp(24px,3.2vw,42px)]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0 opacity-20">
            <CinematicImage
              src="/images/og-forge-film.webp"
              alt=""
              fill
              sizes="100vw"
              className="object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-background via-background/80 to-background" />
          </div>

          <div className="relative z-10 mx-auto grid max-w-[1360px] grid-cols-1 gap-6 px-[clamp(16px,4vw,48px)] lg:grid-cols-12 lg:gap-8">
            <div className="flex flex-col gap-5 lg:col-span-4">
              <TiltCard className="p-5 sm:p-6" maxTilt={3.5}>
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  WHO CAN APPLY
                </span>
                <h2 className="mt-1 font-display text-xl font-bold text-soft-white">
                  Open to All Students
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-titanium">
                  <li>• 1st through 4th year students from any branch</li>
                  <li>• Students curious about robotics, electronics, software, or design</li>
                  <li>• Beginners ready to learn alongside student mentors</li>
                </ul>
              </TiltCard>

              <TiltCard className="p-5 sm:p-6" maxTilt={3.5}>
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent-text">
                  CURRENT BATCH
                </span>
                <p className="mt-1 font-display text-xl font-bold text-soft-white">
                  {cohortText}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                  Student leads check applications every week and invite selected students for a quick, friendly workshop chat.
                </p>
              </TiltCard>
            </div>

            <div className="glass-metal rounded-lg p-5 sm:p-7 lg:col-span-8">
              <div className="mb-6 border-b border-border pb-4">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  JOIN BUILD CLUB
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                  Membership Application
                </h2>
              </div>
              <MembershipForm
                membershipOpen={settings.membership_open}
                existingApplication={existingApplication}
              />
            </div>
          </div>
        </section>

        <CmsSlotRenderer components={cmsComponents} slot="middle" />
        <CmsSlotRenderer components={cmsComponents} slot="bottom" />
      </main>

      <SiteFooter />
    </div>
  );
}
