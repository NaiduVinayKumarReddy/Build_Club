import React from "react";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ProfileClient } from "@/components/profile/ProfileClient";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { getClubSettings } from "@/lib/data/repository";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import type { EventRegistration } from "@/lib/types/domain";
import { overallStatus } from "@/lib/utilities/registration-status";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Profile",
  description: "Manage your BUILD CLUB profile photo, LinkedIn profile, and resume.",
  robots: { index: false, follow: false },
};

function escapeRegExp(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export default async function ProfilePage() {
  const member = await getMemberSession();
  if (!member) {
    redirect("/api/auth/google?next=%2Fprofile");
  }

  const settings = await getClubSettings();

  let registrations: Array<{
    id: string;
    event_id: string;
    event_title: string;
    event_slug: string | null;
    status: ReturnType<typeof overallStatus>;
    code: string | null;
    team: string | null;
    created_at: string;
  }> = [];
  let application: {
    id: string;
    primary_track: string;
    status: string;
    reviewer_notes: string | null;
    created_at: string;
  } | null = null;

  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      const emailRegex = new RegExp(`^${escapeRegExp(member.email)}$`, "i");
      const ownerFilter = {
        $or: [{ email: member.email.toLowerCase() }, { user_id: member.id }, { email: emailRegex }],
      };
      const [regDocs, appDoc, eventDocs] = await Promise.all([
        db
          .collection("event_registrations")
          .find(ownerFilter)
          .sort({ updated_at: -1, created_at: -1 })
          .toArray(),
        db
          .collection("membership_applications")
          .findOne(ownerFilter, { sort: { updated_at: -1, created_at: -1 } }),
        db
          .collection("events")
          .find({}, { projection: { id: 1, title: 1, slug: 1 } })
          .toArray(),
      ]);
      const eventMap = new Map(
        eventDocs.map((e) => [
          String(e.id),
          { title: String(e.title ?? ""), slug: typeof e.slug === "string" ? e.slug : null },
        ])
      );

      registrations = regDocs.map((r) => {
        const ev = eventMap.get(String(r.event_id));
        return {
          id: String(r.id),
          event_id: String(r.event_id),
          event_title: String(r.event_title || ev?.title || r.event_id),
          event_slug: ev?.slug ?? null,
          status: overallStatus(r as unknown as EventRegistration),
          code: (r.status === "confirmed" && r.pass?.team_id) || r.code || null,
          team: r.team_members ? String(r.team_name) : null,
          created_at: String(r.updated_at ?? r.created_at),
        };
      });
      if (appDoc) {
        application = {
          id: String(appDoc.id),
          primary_track: String(appDoc.primary_track),
          status: String(appDoc.status || "pending"),
          reviewer_notes:
            typeof appDoc.reviewer_notes === "string" ? appDoc.reviewer_notes : null,
          created_at: String(appDoc.updated_at ?? appDoc.created_at),
        };
      }
    } catch {
      // keep safe empty activity list
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <PageBanner
          eyebrow={`ROLL NO · ${member.rollNumber}`}
          title={member.name}
          description="Upload a custom profile picture, link your LinkedIn profile, and keep your resume ready for BUILD CLUB coordinators."
        />

        <section className="bg-surface">
          <div className="page-container section-y">
            <ProfileClient
              initialProfile={member}
              registrations={registrations}
              application={application}
              membershipOpen={settings.membership_open}
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
