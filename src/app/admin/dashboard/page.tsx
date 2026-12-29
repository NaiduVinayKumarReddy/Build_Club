import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const { session, snapshot } = await requireAdminPage();

  return (
    <AdminShell
      session={session}
      title="Overview"
      subtitle="What needs you today, and what is coming up."
    >
      <AdminWorkspace section="overview" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
