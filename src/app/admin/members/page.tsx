import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminMembersPage() {
  const { session, snapshot } = await requireAdminPage("members");

  return (
    <AdminShell
      session={session}
      title="Member Profiles & Resumes"
      subtitle="Inspect signed-in @vishnu.edu.in members, aliases, LinkedIn links, and uploaded resumes."
    >
      <AdminWorkspace section="members" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
