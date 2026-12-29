import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminComponentsPage() {
  const { session, snapshot } = await requireAdminPage("components");

  return (
    <AdminShell
      session={session}
      title="Components & Page Visibility"
      subtitle="Show or hide website sections, and create, insert, edit, hide, or delete custom page components."
    >
      <AdminWorkspace section="components" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
