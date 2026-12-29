import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const { session, snapshot } = await requireAdminPage("events");

  return (
    <AdminShell
      session={session}
      title="Events Management"
      subtitle="Create, edit, publish, or archive workshops, build sprints, and hackathons."
    >
      <AdminWorkspace section="events" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
