import React from "react";
import { redirect } from "next/navigation";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { ProfileClient } from "@/components/profile/ProfileClient";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "My Profile — BUILD CLUB",
  description: "Manage your BUILD CLUB nickname/alias, avatar, LinkedIn profile, and resume.",
  robots: { index: false, follow: false },
};

export default async function ProfilePage() {
  const member = await getMemberSession();
  if (!member) {
    redirect("/api/auth/google?next=%2Fprofile");
  }

  let registrations: Array<{
    id: string;
    event_id: string;
    event_title: string;
    status: string;
    created_at: string;
  }> = [];
  let application: {
    id: string;
    primary_track: string;
    status: string;
    created_at: string;
  } | null = null;

  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      const [regDocs, appDoc] = await Promise.all([
        db
          .collection("event_registrations")
          .find({ email: member.email })
          .sort({ created_at: -1 })
          .toArray(),
        db.collection("membership_applications").findOne({ email: member.email }),
      ]);
      registrations = regDocs.map((r) => ({
        id: String(r.id),
        event_id: String(r.event_id),
        event_title: String(r.event_title ?? r.event_id),
        status: String(r.status),
        created_at: String(r.created_at),
      }));
      if (appDoc) {
        application = {
          id: String(appDoc.id),
          primary_track: String(appDoc.primary_track),
          status: String(appDoc.status),
          created_at: String(appDoc.created_at),
        };
      }
    } catch {
      // keep safe empty activity list
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />

      <main id="main-content" tabIndex={-1} className="flex-1">
        <PageBanner
          eyebrow="MEMBER PROFILE"
          title={member.nickname ? `Welcome, ${member.nickname}` : member.name}
          description="Set your display nickname/alias, upload a custom profile picture, link LinkedIn, and keep your resume ready for BUILD CLUB coordinators."
        />

        <section className="py-[clamp(24px,3.2vw,42px)]">
          <div className="mx-auto max-w-[1360px] px-[clamp(16px,4vw,48px)]">
            <ProfileClient
              initialProfile={member}
              registrations={registrations}
              application={application}
            />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
