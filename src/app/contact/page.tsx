import React from "react";
import { Globe, Mail, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { ContactForm } from "@/components/forms/ContactForm";
import { getClubSettings } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact — Enter the Workshop",
  description:
    "Contact BUILD CLUB at Vishnu Institute of Technology, Bhimavaram for workshops, collaborations, and workbench inquiries.",
};

export default async function ContactPage() {
  const settings = await getClubSettings();

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="STUDIO DESK // TRANSMISSION PORTAL"
          serial="16.5449° N · 81.5212° E"
          title="Connect with BUILD CLUB"
          description="Questions about joining, proposing a technical clinic, or collaborating across departments at Vishnu Institute of Technology."
        />

        <section className="py-12 lg:py-16">
          <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
            <div className="flex flex-col gap-5 lg:col-span-5">
              <TiltCard className="p-6" maxTilt={3.5}>
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  ATELIER DESK // BUILD CLUB
                </span>
                <p className="mt-2 font-display text-xl font-bold text-soft-white">
                  The Makers&apos; Studio — Bhimavaram
                </p>
                <p className="mt-2 text-sm text-titanium">
                  Independent Student Engineering Atelier for hardware, robotics, software, and experimental fabrication.
                </p>
              </TiltCard>

              <TiltCard className="p-6" maxTilt={3.5}>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-5 w-5 text-accent-secondary" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] uppercase text-text-muted">
                      COORDINATES HUD
                    </span>
                    <p className="mt-0.5 text-sm text-soft-white">
                      Vishnupur, Bhimavaram, West Godavari, Andhra Pradesh 534202
                    </p>
                    <p className="mt-1 font-mono text-xs text-accent-secondary tabular-nums">
                      16.5449° N, 81.5212° E
                    </p>
                  </div>
                </div>
              </TiltCard>

              <TiltCard className="p-6" maxTilt={3.5}>
                <div className="flex items-start gap-3">
                  <Mail className="mt-0.5 h-5 w-5 text-accent" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] uppercase text-text-muted">
                      STUDIO EMAIL
                    </span>
                    <p className="mt-0.5 font-mono text-sm font-medium text-soft-white">
                      {settings.contact_email}
                    </p>
                  </div>
                </div>
              </TiltCard>

              <div className="glass-metal-subtle rounded-lg p-6">
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-5 w-5 text-accent-secondary" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] uppercase text-text-muted">
                      COMMUNITY CHANNELS
                    </span>
                    <div className="mt-2 flex flex-col gap-1.5 text-sm">
                      <span className="font-mono text-xs text-soft-white">
                        GitHub · Discord · Instagram · LinkedIn
                      </span>
                      <span className="font-mono text-xs text-text-muted">
                        [Placeholder: Official club GitHub / Instagram / LinkedIn links]
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="glass-metal hud-corners rounded-lg p-6 sm:p-8 lg:col-span-7">
              <div className="mb-6 border-b border-border pb-4">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  DIRECT TRANSMISSION // TERMINAL 01
                </span>
                <h2 className="mt-1 font-display text-2xl font-bold text-soft-white">
                  Send a Message
                </h2>
              </div>
              <ContactForm />
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
