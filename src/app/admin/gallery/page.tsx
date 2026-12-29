import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminGalleryPage() {
  const { session, snapshot } = await requireAdminPage("gallery");

  return (
    <AdminShell
      session={session}
      title="Gallery Management"
      subtitle="Add, categorize, or remove studio photography and prototype video entries."
    >
      <AdminWorkspace section="gallery" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
