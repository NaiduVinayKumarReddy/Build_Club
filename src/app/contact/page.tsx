import React from "react";
import { Globe, Mail, MapPin, UserCheck } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { CmsSlotRenderer } from "@/components/cms/CmsSlotRenderer";
import { ContactForm } from "@/components/forms/ContactForm";
import { getVisibleCmsComponents } from "@/lib/data/repository";
import { CLUB_CONTACT_CONFIG } from "@/lib/data/site-config";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact — BUILD CLUB",
  description:
    "Contact BUILD CLUB for workshops, collaborations, and general questions.",
};

export default async function ContactPage() {
  const cmsComponents = await getVisibleCmsComponents("contact");
  const { email, facultyContact, socialLinks } = CLUB_CONTACT_CONFIG;
  const hasEmail = email.length > 0;
  const hasFaculty =
    facultyContact.name.length > 0 || facultyContact.email.length > 0;
  const hasSocials = socialLinks.length > 0;
  const showChannelsCard = hasEmail || hasFaculty || hasSocials;

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="CONTACT US"
          title="Get in Touch with BUILD CLUB"
          description="Ask about joining, planning a workshop, or working together across branches."
        />

        <CmsSlotRenderer components={cmsComponents} slot="top" />

        <section className="py-[clamp(24px,3.2vw,42px)]">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-6 px-[clamp(16px,4vw,48px)] lg:grid-cols-12 lg:gap-8">
            <div className="flex flex-col gap-4 lg:col-span-5">
              <TiltCard className="p-6" maxTilt={3.5}>
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  WORKSHOP DESK
                </span>
                <p className="mt-2 font-display text-xl font-bold text-soft-white">
                  BUILD CLUB — VIT Bhimavaram
                </p>
                <p className="mt-2 text-sm text-titanium [text-wrap:pretty]">
                  Student engineering community for hardware, robotics, software, and hands-on building.
                </p>
              </TiltCard>

              <TiltCard className="p-6" maxTilt={3.5}>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-accent-secondary" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] uppercase text-text-muted">
                      WORKSHOP ADDRESS
                    </span>
                    <p className="mt-0.5 text-sm text-soft-white">
                      Vishnupur, Bhimavaram, West Godavari, Andhra Pradesh 534202
                    </p>
                  </div>
                </div>
              </TiltCard>

              {showChannelsCard && (
                <div className="glass-metal-subtle rounded-lg p-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-2.5">
                      <Globe className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                      <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                        DIRECT CHANNELS
                      </span>
                    </div>

                    {hasEmail && (
                      <div className="flex items-start gap-2.5">
                        <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                        <div>
                          <span className="block font-mono text-[10px] uppercase text-text-muted">
                            Club Email
                          </span>
                          <a
                            href={`mailto:${email}`}
                            className="text-sm font-medium text-soft-white underline-offset-4 hover:text-accent-text hover:underline"
                          >
                            {email}
                          </a>
                        </div>
                      </div>
                    )}

                    {hasFaculty && (
                      <div className="flex items-start gap-2.5">
                        <UserCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
                        <div>
                          <span className="block font-mono text-[10px] uppercase text-text-muted">
                            Faculty Contact
                          </span>
                          {facultyContact.name && (
                            <p className="text-sm font-medium text-soft-white">
                              {facultyContact.name}
                              {facultyContact.role ? ` · ${facultyContact.role}` : ""}
                            </p>
                          )}
                          {facultyContact.email && (
                            <a
                              href={`mailto:${facultyContact.email}`}
                              className="text-sm text-titanium underline-offset-4 hover:text-accent-text hover:underline"
                            >
                              {facultyContact.email}
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {hasSocials && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {socialLinks.map((social) => (
                          <a
                            key={social.label}
                            href={social.href}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center rounded border border-border bg-surface px-3 py-1.5 font-mono text-xs text-soft-white transition-colors hover:border-accent hover:text-accent-text"
                          >
                            {social.label}
                          </a>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="glass-metal hud-corners rounded-lg p-6 sm:p-8 lg:col-span-7">
              <div className="mb-6 border-b border-border pb-4">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  DIRECT MESSAGE
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                  Send a Message
                </h2>
              </div>
              <ContactForm />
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
