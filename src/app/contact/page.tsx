import React from "react";
import { Globe, MapPin } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { ContactForm } from "@/components/forms/ContactForm";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Contact — Enter the Workshop",
  description:
    "Contact BUILD CLUB for workshops, collaborations, and workbench inquiries.",
};

export default function ContactPage() {
  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="STUDIO DESK"
          title="Connect with BUILD CLUB"
          description="Questions about joining, proposing a technical clinic, or collaborating across departments."
        />

        <section className="py-[clamp(48px,7vw,96px)]">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <div className="flex flex-col gap-5 lg:col-span-5">
              <TiltCard className="p-6" maxTilt={3.5}>
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  ATELIER DESK
                </span>
                <p className="mt-2 font-display text-xl font-bold text-soft-white">
                  BUILD CLUB — The Makers&apos; Studio
                </p>
                <p className="mt-2 text-sm text-titanium [text-wrap:pretty]">
                  Independent student engineering community for hardware, robotics, software, and experimental fabrication.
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

              <div className="glass-metal-subtle rounded-lg p-6">
                <div className="flex items-start gap-3">
                  <Globe className="mt-0.5 h-5 w-5 text-accent-secondary" aria-hidden="true" />
                  <div>
                    <span className="font-mono text-[11px] uppercase text-text-muted">
                      COMMUNITY CHANNELS
                    </span>
                    <p className="mt-2 text-sm text-titanium [text-wrap:pretty]">
                      Use the direct message desk on the right to reach student organizers for workbench hours or collaboration requests.
                    </p>
                  </div>
                </div>
              </div>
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
      </main>

      <SiteFooter />
    </div>
  );
}
