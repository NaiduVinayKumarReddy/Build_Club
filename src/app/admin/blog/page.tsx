import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminBlogPage() {
  const { session, snapshot } = await requireAdminPage();

  return (
    <AdminShell
      session={session}
      title="Journal & Blog Publishing"
      subtitle="Draft, edit, and publish technical essays and hardware build logs."
    >
      <AdminWorkspace section="blog" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
