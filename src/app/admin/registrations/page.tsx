import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminRegistrationsPage() {
  const { session, snapshot } = await requireAdminPage("registrations");

  return (
    <AdminShell
      session={session}
      title="Registration Management"
      subtitle="Inspect attendee submissions, update slot statuses, and export verified CSV rosters."
    >
      <AdminWorkspace section="registrations" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
