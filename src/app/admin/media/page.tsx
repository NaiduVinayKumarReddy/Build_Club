import React from "react";
import { AdminMediaLibrary } from "@/components/admin/AdminMediaLibrary";
import { AdminShell } from "@/components/admin/AdminShell";
import { can } from "@/lib/auth/permissions";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminMediaPage() {
  const { session } = await requireAdminPage("gallery");

  return (
    <AdminShell
      session={session}
      title="Media library"
      subtitle="Every image uploaded in the CMS, and where it is used."
    >
      <AdminMediaLibrary canDelete={can(session.role, "gallery", "delete")} />
    </AdminShell>
  );
}
