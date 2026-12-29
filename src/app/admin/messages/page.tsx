import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminMessagesPage() {
  const { session, snapshot } = await requireAdminPage("messages");

  return (
    <AdminShell
      session={session}
      title="Contact Messages"
      subtitle="Read inquiries submitted via the public Contact form and track replies."
    >
      <AdminWorkspace section="messages" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
