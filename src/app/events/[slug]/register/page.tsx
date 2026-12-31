import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { TeamRegistration } from "@/components/events/TeamRegistration";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { getMemberSession } from "@/lib/auth/member-jwt";
import {
  getEventBySlug,
  getMemberEventRegistration,
  getRenamedEventSlug,
} from "@/lib/data/repository";
import { teamGroupLink, teamPlacesTaken, toMemberRegistration } from "@/lib/data/team-registrations";
import { ensureTeamPass } from "@/lib/data/team-passes";
import { recoverTeamPayment } from "@/lib/data/team-payments";
import { getMongoDb } from "@/lib/db/mongodb";
import { paymentMode } from "@/lib/payments/razorpay";
import type { ClubEvent } from "@/lib/types/domain";
import { canRegisterNow, formatIst, getRegistrationState } from "@/lib/utilities/event-time";
import { teamRules } from "@/lib/validations/team-registration";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const event = await getEventBySlug((await params).slug);
  return {
    title: event ? `Register for ${event.title}` : "Register",
    robots: { index: false },
  };
}

/** Told before anybody pays, not after. */
async function whyClosed(event: ClubEvent): Promise<string | null> {
  const state = getRegistrationState(event);
  if (state === "not_open") {
    return event.registration_opens_at
      ? `Registration opens on ${formatIst(event.registration_opens_at)}.`
      : `Registration for ${event.title} has not opened yet.`;
  }
  if (!canRegisterNow(state)) return `Registration for ${event.title} is closed.`;
  if (event.payment_enabled && paymentMode() === "off") {
    return "Online payment for this event is not set up yet. Please come back later.";
  }
  if (event.capacity && (await teamPlacesTaken(await getMongoDb(), event.id)) >= event.capacity) {
    return "All team places are taken.";
  }
  return null;
}

export default async function TeamRegistrationPage({ params }: Props) {
  const { slug } = await params;
  const [event, member] = await Promise.all([getEventBySlug(slug), getMemberSession()]);
  if (!event) {
    const renamed = await getRenamedEventSlug(slug);
    if (renamed) permanentRedirect(`/events/${renamed}/register`);
    notFound();
  }
  const rules = teamRules(event);
  if (!rules || event.registration_url) redirect(`/events/${event.slug}#register`);

  let found = member && (await getMemberEventRegistration(event.id, member.email));
  if (member && event.payment_enabled && (!found || found.payment?.status === "rejected")) {
    await recoverTeamPayment(event.id, member.email);
    found = await getMemberEventRegistration(event.id, member.email);
  }
  const closedReason = await whyClosed(event);
  const existing = found && (await ensureTeamPass(await getMongoDb(), found));
  const groupLink = existing && (await teamGroupLink(await getMongoDb(), existing));

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <header className="border-b border-soft-border bg-mist-mint">
          <div className="page-container py-gutter-xl md:py-section-sm">
            <div className="mx-auto flex max-w-[800px] flex-col gap-gutter-sm">
              <Link
                href={`/events/${event.slug}`}
                className="inline-flex min-h-[24px] w-fit items-center gap-gutter-xs font-label text-label-lg text-secondary transition-colors duration-state-change hover:text-primary"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                Event details
              </Link>
              <p className="font-mono text-mono-sm uppercase text-secondary">Team registration</p>
              <h1 className="text-balance break-words poster font-display text-display-md-mobile text-on-surface md:text-display-md">
                {event.title}
              </h1>
            </div>
          </div>
        </header>
        <div className="page-container py-gutter-xl md:py-section-sm">
          <div className="mx-auto max-w-[800px]">
            {member ? (
              <TeamRegistration
                event={{
                  id: event.id,
                  slug: event.slug,
                  title: event.title,
                  rules,
                  questions: event.custom_fields ?? [],
                  payment:
                    event.payment_enabled && event.payment_amount
                      ? {
                          amount: event.payment_amount,
                          instructions: event.payment_instructions ?? "",
                        }
                      : null,
                }}
                existing={existing ? toMemberRegistration(existing) : null}
                groupLink={groupLink}
                leader={{
                  full_name: member.name,
                  roll_number: member.rollNumber,
                  email: member.email,
                }}
                closedReason={closedReason}
              />
            ) : (
              <LoginRequiredGate
                title={closedReason ?? `Sign in to register for ${event.title}`}
                description={
                  closedReason
                    ? "Already registered? Sign in with your college account to see your status."
                    : "The team leader signs in with their @vishnu.edu.in Google account and registers the whole team. The other members do not need to sign in."
                }
              />
            )}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
