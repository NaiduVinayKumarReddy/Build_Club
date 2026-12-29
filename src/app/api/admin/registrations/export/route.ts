import { siteUrl } from "@/lib/utilities/site-url";
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/permissions";
import { getAdminSnapshot } from "@/lib/data/repository";
import type { EventRegistration } from "@/lib/types/domain";
import { formatCsvCell } from "@/lib/utilities/csv";

export async function GET(req: NextRequest) {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.status === "forbidden" || !can(auth.session.role, "registrations", "read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const eventId = req.nextUrl.searchParams.get("eventId");
  const snapshot = await getAdminSnapshot();
  const rows = eventId
    ? snapshot.registrations.filter((r) => r.event_id === eventId)
    : snapshot.registrations;

  // Gather any custom response keys across the exported registrations
  const customKeys: string[] = [];
  const customLabels = new Map<string, string>();
  for (const ev of snapshot.events) {
    if (eventId && ev.id !== eventId) continue;
    for (const f of ev.custom_fields ?? []) {
      if (!customLabels.has(f.id)) {
        customLabels.set(f.id, f.label);
        customKeys.push(f.id);
      }
    }
  }
  for (const r of rows) {
    if (r.custom_responses) {
      for (const key of Object.keys(r.custom_responses)) {
        if (!customLabels.has(key)) {
          customLabels.set(key, key);
          customKeys.push(key);
        }
      }
    }
  }

  // Team columns only appear when the export contains teams
  const hasTeams = rows.some((r) => r.team_members);
  const memberCount = Math.max(0, ...rows.map((r) => r.team_members?.length ?? 0));
  const slots = Array.from({ length: memberCount }, (_, i) => i);
  const teamHeader = hasTeams
    ? [
        "Reference",
        "Members",
        "Fee",
        "Transaction Reference",
        "Payment Status",
        "Rejection Reason",
        "Payment Reviewed By",
        "Payment Reviewed At",
        "Internal Notes",
        "Team ID",
        "Team Pass",
        ...slots.flatMap((i) =>
          ["Name", "Mobile", "Roll Number", "Year", "Branch"].map((label) => `Member ${i + 1} ${label}`)
        ),
      ]
    : [];
  const teamCells = (r: EventRegistration) =>
    hasTeams
      ? [
          r.code,
          r.team_members && String(r.team_members.length),
          r.payment && String(r.payment.amount),
          r.payment?.reference,
          r.payment?.status,
          r.payment?.rejection_reason,
          r.payment?.reviewed_by,
          r.payment?.reviewed_at,
          r.internal_notes,
          r.pass?.team_id,
          r.status === "confirmed" && r.pass ? `${siteUrl()}/team-pass/${r.pass.token}` : null,
          ...slots.flatMap((i) => {
            const m = r.team_members?.[i];
            return [m?.full_name, m?.phone, m?.roll_number, m?.year_of_study, m?.branch];
          }),
        ].map((value) => formatCsvCell(value))
      : [];

  const header = [
    "Registration ID",
    "Event",
    "Full Name",
    "Email",
    "Roll Number",
    "Phone",
    "Team",
    "Notes",
    "Status",
    "Created At",
    ...teamHeader,
    ...customKeys.map((k) => formatCsvCell(customLabels.get(k) || k)),
  ].join(",");

  const body = rows
    .map((r) =>
      [
        formatCsvCell(r.id),
        formatCsvCell(r.event_title || r.event_id),
        formatCsvCell(r.full_name),
        formatCsvCell(r.email),
        formatCsvCell(r.roll_number),
        formatCsvCell(r.phone || ""),
        formatCsvCell(r.team_name),
        formatCsvCell(r.notes || ""),
        formatCsvCell(r.status),
        formatCsvCell(r.created_at),
        ...teamCells(r),
        ...customKeys.map((k) => {
          const val = r.custom_responses?.[k];
          return formatCsvCell(val === undefined || val === null ? "" : String(val));
        }),
      ].join(",")
    )
    .join("\n");

  const csv = `${header}\n${body}`;

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="buildclub-registrations.csv"',
      "Cache-Control": "no-store",
    },
  });
}
