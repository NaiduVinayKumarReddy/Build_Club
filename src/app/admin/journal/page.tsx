import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminJournalPage() {
  const { session, snapshot } = await requireAdminPage("journal");

  return (
    <AdminShell
      session={session}
      title="Journal"
      subtitle="Write, preview and publish build logs and lab notes."
    >
      <AdminWorkspace section="journal" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
