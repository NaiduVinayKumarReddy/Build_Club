import React from "react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ClubAddress } from "@/components/layout/ClubAddress";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ContactForm } from "@/components/forms/ContactForm";
import { getSiteChrome, getVisibleCmsComponents } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact",
  description:
    "Contact BUILD CLUB for workshops, collaborations, and general questions.",
  alternates: { canonical: "/contact" },
};

const channelLink = "w-fit break-all inline-flex min-h-[32px] items-center font-body text-body-lg text-secondary transition-colors duration-state-change hover:text-primary";

export default async function ContactPage() {
  const [cmsComponents, chrome] = await Promise.all([
    getVisibleCmsComponents("contact"),
    getSiteChrome(),
  ]);
  const { contactEmail: email, faculty: facultyContact, socialLinks, address } = chrome;
  const showChannels = Boolean(
    email || facultyContact.name || facultyContact.email || socialLinks.length
  );

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageBanner
          drawing="drafting"
          title="Get in Touch with BUILD CLUB"
          description="Ask about joining, planning a workshop, or working together across branches."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="page-container section-y">
            <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
              <div className="flex flex-col gap-gutter-lg lg:col-span-5">
                <div className="flex flex-col gap-gutter-md">
                  <h2 className="poster font-display text-display-md-mobile text-on-surface md:text-display-md">
                    Come by the workshop
                  </h2>
                  <ClubAddress
                    address={address}
                    className="text-headline-sm font-normal leading-relaxed text-on-surface"
                  />
                </div>

                {showChannels && (
                  <div className="flex flex-col gap-gutter-sm border-t border-border-strong pt-gutter-lg">
                    <h3 className="font-headline text-headline-sm text-on-surface">Direct channels</h3>
                    {email && (
                      <a href={`mailto:${email}`} className={channelLink}>
                        {email}
                      </a>
                    )}
                    {facultyContact.name && (
                      <p className="font-body text-body-md text-on-surface">
                        {facultyContact.name}
                        {facultyContact.role ? `, ${facultyContact.role}` : ""}
                      </p>
                    )}
                    {facultyContact.email && (
                      <a href={`mailto:${facultyContact.email}`} className={channelLink}>
                        {facultyContact.email}
                      </a>
                    )}
                    {socialLinks.length > 0 && (
                      <div className="flex flex-wrap gap-x-gutter-md gap-y-gutter-xs">
                        {socialLinks.map((social) => (
                          <a
                            key={social.label}
                            href={social.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={channelLink}
                          >
                            {social.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <div className="flex flex-col gap-gutter-lg border-t-4 border-primary bg-surface-container-low p-gutter-lg md:p-section-sm">
                  <h2 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                    Send a message
                  </h2>
                  <ContactForm />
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
