import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const dynamic = "force-dynamic";

export default async function AdminProjectsPage() {
  const { session, snapshot } = await requireAdminPage("projects");

  return (
    <AdminShell
      session={session}
      title="Project Management"
      subtitle="Publish and curate member hardware, IoT, creative tech, and software builds."
    >
      <AdminWorkspace section="projects" session={session} initialData={snapshot} />
    </AdminShell>
  );
}
