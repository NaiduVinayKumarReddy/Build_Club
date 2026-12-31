import React from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminWorkspace } from "@/components/admin/AdminWorkspace";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { paymentMode } from "@/lib/payments/razorpay";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const startNew = (await searchParams).new === "1";
  const { session, snapshot } = await requireAdminPage("events");

  return (
    <AdminShell
      session={session}
      title="Events"
      subtitle="Plan, publish and look back on workshops, sprints and hackathons."
    >
      <AdminWorkspace section="events" session={session} initialData={snapshot} startNew={startNew} paymentMode={paymentMode()} />
    </AdminShell>
  );
}
