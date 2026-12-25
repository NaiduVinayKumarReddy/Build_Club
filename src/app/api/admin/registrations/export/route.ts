import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";
import { getAdminSnapshot } from "@/lib/data/repository";
import { formatCsvCell } from "@/lib/utilities/csv";

export async function GET(req: NextRequest) {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.status === "forbidden") {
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

  const header = [
    "Registration ID",
    "Event",
    "Full Name",
    "Nickname",
    "Email",
    "Roll Number",
    "Branch",
    "Year",
    "Phone",
    "Team",
    "Notes",
    "Status",
    "Created At",
    ...customKeys.map((k) => formatCsvCell(customLabels.get(k) || k)),
  ].join(",");

  const body = rows
    .map((r) =>
      [
        formatCsvCell(r.id),
        formatCsvCell(r.event_title || r.event_id),
        formatCsvCell(r.full_name),
        formatCsvCell(r.nickname || ""),
        formatCsvCell(r.email),
        formatCsvCell(r.roll_number),
        formatCsvCell(r.branch),
        formatCsvCell(r.year_of_study),
        formatCsvCell(r.phone || ""),
        formatCsvCell(r.team_name),
        formatCsvCell(r.notes || ""),
        formatCsvCell(r.status),
        formatCsvCell(r.created_at),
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
