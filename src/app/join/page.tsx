import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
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
  title: "Join Us",
  description:
    "Apply to join BUILD CLUB at Vishnu Institute of Technology.",
  alternates: { canonical: "/join" },
};

const ELIGIBILITY = [
  "1st through 4th year students from any branch",
  "Curious about robotics, electronics, software, or design",
  "Beginners ready to learn alongside student mentors",
];

export default async function JoinPage() {
  const [settings, cmsComponents, member] = await Promise.all([
    getClubSettings(),
    getVisibleCmsComponents("join"),
    getMemberSession(),
  ]);
  const existingApplication = member
    ? await getMemberApplication(member.email)
    : null;
  // The CMS label replaces the default heading once an administrator has written one
  const cohort = settings.membership_cohort_label;
  const batchTitle =
    /\[Placeholder:/i.test(cohort) || cohort === "Current semester intake"
      ? "Weekly Application Review"
      : cohort;

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageBanner
          drawing="soldering"
          tone="mint"
          title="BUILD SOMETHING THAT MATTERS."
          description="You don't need to know everything to start building. You just need curiosity and a willingness to learn."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="page-container section-y">
            <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
              <aside className="flex flex-col gap-gutter-xl lg:sticky lg:top-28 lg:col-span-5 lg:pr-section-sm">
                <div className="flex flex-col gap-gutter-md">
                  <h2 className="poster font-display text-display-md-mobile text-on-surface md:text-display-md">
                    Open to all students
                  </h2>
                  <ul className="font-body text-body-lg text-on-surface">
                    {ELIGIBILITY.map((item) => (
                      <li key={item} className="border-t border-border-strong py-gutter-md">
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="flex flex-col gap-gutter-xs border-l-4 border-signal pl-gutter-md">
                  <h3 className="font-headline text-headline-sm text-on-surface">{batchTitle}</h3>
                  <p className="text-pretty font-body text-body-md text-on-surface-variant">
                    Student leads review applications every week and invite applicants for a quick,
                    friendly workshop chat.
                  </p>
                </div>
              </aside>

              <div className="lg:col-span-7">
                <div className="border-t-4 border-primary bg-surface-container-low p-gutter-lg md:p-section-sm">
                  <div className="mb-gutter-lg">
                    <h2 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                      Tell us what you want to build
                    </h2>
                  </div>
                  <MembershipForm
                    membershipOpen={settings.membership_open}
                    existingApplication={existingApplication}
                  />
                </div>
              </div>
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
