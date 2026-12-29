import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { MembershipForm } from "@/components/forms/MembershipForm";
import { Icon } from "@/components/ui/Icon";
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
          eyebrow="Join BUILD CLUB"
          title="BUILD SOMETHING THAT MATTERS."
          description="You don't need to know everything to start building. You just need curiosity and a willingness to learn."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="mx-auto max-w-[1200px] px-gutter-md py-section-md md:px-gutter-lg">
            <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
              <aside className="flex flex-col gap-gutter-lg lg:col-span-4">
                <div className="flex flex-col gap-gutter-md rounded-md border border-soft-border bg-clean-off-white p-gutter-lg">
                  <span className="font-mono text-mono-sm uppercase text-secondary">
                    Who Can Apply
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    Open to All Students
                  </h2>
                  <ul className="flex flex-col gap-gutter-sm font-body text-body-sm text-on-surface-variant">
                    {ELIGIBILITY.map((item) => (
                      <li key={item} className="flex items-start gap-gutter-xs">
                        <Icon name="check_circle" size={18} className="mt-1 text-secondary" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-gutter-xs rounded-md border border-soft-border bg-surface-container-low p-gutter-lg">
                  <span className="font-mono text-mono-sm uppercase text-outline">
                    Current Batch
                  </span>
                  <h3 className="font-headline text-title-md text-on-surface">{batchTitle}</h3>
                  <p className="text-pretty font-body text-body-sm text-on-surface-variant">
                    Student leads review applications every week and invite applicants for a quick,
                    friendly workshop chat.
                  </p>
                </div>

                <div className="flex items-start gap-gutter-sm rounded-md border border-soft-border bg-mist-mint p-gutter-md">
                  <Icon name="lightbulb" size={20} className="mt-1 text-on-mist-mint" />
                  <p className="font-body text-body-sm text-on-mist-mint">
                    Beginners are welcome. Curiosity matters more than experience.
                  </p>
                </div>
              </aside>

              <div className="lg:col-span-8">
                <div className="rounded-md border border-soft-border bg-clean-off-white p-gutter-lg md:p-gutter-xl">
                  <div className="mb-gutter-lg flex flex-col gap-gutter-xs border-b border-soft-border pb-gutter-lg">
                    <span className="font-mono text-mono-sm uppercase text-outline">
                      Membership Application
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface">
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
