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

  const header = [
    "Registration ID",
    "Event",
    "Full Name",
    "Email",
    "Roll Number",
    "Branch",
    "Year",
    "Team",
    "Status",
    "Created At",
  ].join(",");

  const body = rows
    .map((r) =>
      [
        formatCsvCell(r.id),
        formatCsvCell(r.event_title || r.event_id),
        formatCsvCell(r.full_name),
        formatCsvCell(r.email),
        formatCsvCell(r.roll_number),
        formatCsvCell(r.branch),
        formatCsvCell(r.year_of_study),
        formatCsvCell(r.team_name),
        formatCsvCell(r.status),
        formatCsvCell(r.created_at),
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
