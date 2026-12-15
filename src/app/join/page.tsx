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
    "Apply to join BUILD CLUB — The Forge Film // Atelier at Vishnu Institute of Technology, Bhimavaram.",
};

export default async function JoinPage() {
  const settings = await getClubSettings();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="PORTAL // ENTER THE WORKSHOP"
          serial="COHORT // OPEN INTAKE · 16.54° N"
          title="Step onto the workshop floor."
          description="Open to students across every engineering branch and year at Vishnu Institute of Technology. Curiosity and willingness to build matter more than prior awards."
        />

        <section className="relative overflow-hidden py-12 lg:py-16">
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

          <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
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

              <div className="rounded-lg border border-concrete-ink/20 bg-concrete p-6 text-concrete-ink shadow-xl">
                <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent">
                  ACTIVE COHORT
                </span>
                <p className="mt-1 font-display text-xl font-bold">
                  {settings.membership_cohort_label}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-concrete-muted">
                  Applications are reviewed by student leads weekly. Shortlisted applicants
                  are invited to an informal bench conversation inside the studio.
                </p>
              </div>
            </div>

            <div className="glass-metal hud-corners rounded-lg p-6 sm:p-8 lg:col-span-8">
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                <div>
                  <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                    APPLICATION DOSSIER // TERMINAL 02
                  </span>
                  <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                    Membership Application
                  </h2>
                </div>
                <span className="font-mono text-[10px] tracking-widest text-accent-secondary">
                  16.5449° N · 81.5212° E
                </span>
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
