import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminApplicationsPage() {
  const { session, snapshot } = await requireAdminPage("applications");

  return (
    <AdminShell
      session={session}
      title="Membership Applications"
      subtitle="Review student applications, inspect tracks, and update intake decisions."
    >
      <AdminWorkspace section="applications" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
