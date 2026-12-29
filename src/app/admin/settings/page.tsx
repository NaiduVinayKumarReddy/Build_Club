import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const { session, snapshot } = await requireAdminPage("adminRoles");

  return (
    <AdminShell
      session={session}
      title="Studio Settings & Permissions"
      subtitle="Configure membership intake status, contact settings, and authorized admin roles."
    >
      <AdminWorkspace section="settings" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
