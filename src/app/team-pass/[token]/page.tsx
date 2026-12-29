import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { getTeamPass } from "@/lib/data/team-passes";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Team pass",
  robots: { index: false, follow: false },
  // The address is the key to the pass, so it is not passed on to other sites
  referrer: "no-referrer",
};

export default async function TeamPassPage({ params }: { params: Promise<{ token: string }> }) {
  const pass = await getTeamPass((await params).token);
  if (!pass) notFound();
  const facts = [
    ["Date", pass.event.dateLabel],
    ["Where", pass.event.venue],
    ["Team size", `${pass.members.length} members`],
  ].filter(([, value]) => value);

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />
      <main
        id="main-content"
        tabIndex={-1}
        className="blueprint-grid relative isolate flex-1 bg-mist-mint outline-none"
      >
        <div className="page-container py-gutter-xl md:py-section-md">
          {pass.valid ? (
            <article className="pass-enter mx-auto max-w-[680px] overflow-hidden rounded-lg border border-border-strong bg-surface">
              <header className="flex flex-col gap-gutter-md bg-primary p-gutter-lg text-on-primary sm:p-gutter-xl">
                <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                  <p className="font-mono text-mono-sm uppercase">{pass.event.title} · Team pass</p>
                  <p className="inline-flex items-center gap-gutter-xs rounded-sm bg-workshop-amber px-gutter-sm py-gutter-xs font-label text-label-lg text-on-workshop-amber">
                    <Icon name="check_circle" size={18} />
                    Approved team
                  </p>
                </div>
                <div>
                  <h1 className="text-balance break-words font-display text-display-md-mobile md:text-display-md">
                    {pass.teamName}
                  </h1>
                  <p className="mt-gutter-xs break-words font-mono text-headline-sm text-muted-teal">
                    {pass.teamId}
                  </p>
                </div>
              </header>
              <div className="flex flex-col gap-gutter-xl p-gutter-lg sm:p-gutter-xl">
                <dl className="flex flex-wrap gap-x-gutter-xl gap-y-gutter-md">
                  {facts.map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="font-mono text-mono-sm uppercase text-outline">{label}</dt>
                      <dd className="break-words font-body text-body-md">{value}</dd>
                    </div>
                  ))}
                </dl>
                <section>
                  <h2 className="font-headline text-headline-sm">Team members</h2>
                  <ol className="mt-gutter-sm">
                    {pass.members.map((member, index) => (
                      <li
                        key={index}
                        className="grid grid-cols-[32px_1fr] gap-x-gutter-sm border-t border-soft-border py-gutter-md"
                      >
                        <span className="pt-0.5 font-mono text-mono-md text-outline">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 break-words">
                          <span className="font-headline text-title-md">{member.full_name}</span>
                          {index === 0 && (
                            <span className="ml-gutter-sm font-mono text-mono-sm uppercase text-secondary">
                              Leader
                            </span>
                          )}
                          <span className="block font-body text-body-md text-on-surface-variant">
                            {[member.roll_number, member.year_of_study, member.branch]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              </div>
            </article>
          ) : (
            <div className="mx-auto flex max-w-[680px] flex-col items-start gap-gutter-md rounded-lg border border-border-strong bg-surface p-gutter-lg sm:p-gutter-xl">
              <p className="font-mono text-mono-sm uppercase text-outline">{pass.teamId}</p>
              <h1 className="font-display text-display-md-mobile md:text-display-md">
                This pass is not active
              </h1>
              <p className="font-body text-body-lg text-on-surface-variant">
                The club has not approved this team for {pass.event.title} at the moment. The team
                leader can check the registration status or ask the club.
              </p>
              <ButtonLink href="/contact">Contact the club</ButtonLink>
            </div>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
