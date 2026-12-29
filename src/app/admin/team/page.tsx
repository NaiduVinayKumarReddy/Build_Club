import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminTeamPage() {
  const { session, snapshot } = await requireAdminPage("team");

  return (
    <AdminShell
      session={session}
      title="Team Management"
      subtitle="Manage faculty coordinator, student leads, executive committee, and working groups."
    >
      <AdminWorkspace section="team" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
