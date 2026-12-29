import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminAnnouncementsPage() {
  const { session, snapshot } = await requireAdminPage("announcements");

  return (
    <AdminShell
      session={session}
      title="Announcement Management"
      subtitle="Publish priority studio notices, intake calls, and workbench schedule updates."
    >
      <AdminWorkspace section="announcements" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
