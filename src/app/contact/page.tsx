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

const panel =
  "flex flex-col gap-gutter-sm rounded-md border border-soft-border bg-clean-off-white p-gutter-lg";
const channelLink = "w-fit break-all font-body text-body-md text-secondary transition-colors duration-state-change hover:text-primary";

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
          eyebrow="Contact Us"
          title="Get in Touch with BUILD CLUB"
          description="Ask about joining, planning a workshop, or working together across branches."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="bg-surface">
          <div className="page-container section-y">
            <div className="grid grid-cols-1 items-start gap-gutter-xl lg:grid-cols-12">
              <div className="flex flex-col gap-gutter-lg lg:col-span-5">
                <div className={panel}>
                  <span className="font-mono text-mono-sm uppercase text-secondary">
                    Workshop Desk
                  </span>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    BUILD CLUB — VIT Bhimavaram
                  </h2>
                  <p className="text-pretty font-body text-body-md text-on-surface-variant">
                    Student engineering community for hardware, robotics, software, and hands-on
                    building.
                  </p>
                </div>

                <div className={panel}>
                  <span className="font-mono text-mono-sm uppercase text-outline">
                    Workshop Address
                  </span>
                  <ClubAddress
                    address={address}
                    className="text-body-md leading-relaxed text-on-surface"
                  />
                </div>

                {showChannels && (
                  <div className={panel}>
                    <span className="font-mono text-mono-sm uppercase text-outline">
                      Direct Channels
                    </span>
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
                <div className="flex flex-col gap-gutter-lg rounded-md border border-soft-border bg-clean-off-white p-gutter-lg md:p-gutter-xl">
                  <div className="flex flex-col gap-gutter-xs border-b border-soft-border pb-gutter-md">
                    <span className="font-mono text-mono-sm uppercase text-outline">
                      Direct Message
                    </span>
                    <h2 className="font-headline text-headline-md text-on-surface">
                      Send a Message
                    </h2>
                  </div>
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
