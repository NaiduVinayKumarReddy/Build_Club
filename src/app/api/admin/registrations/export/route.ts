import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin-session";
import { getAdminSnapshot } from "@/lib/data/repository";

function csvCell(value: string | null | undefined): string {
  const safe = (value ?? "").replace(/"/g, '""');
  // Prevent CSV formula injection when opened in spreadsheet tools
  const neutralized = /^[=+\-@]/.test(safe) ? `'${safe}` : safe;
  return `"${neutralized}"`;
}

export async function GET(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
        csvCell(r.id),
        csvCell(r.event_title || r.event_id),
        csvCell(r.full_name),
        csvCell(r.email),
        csvCell(r.roll_number),
        csvCell(r.branch),
        csvCell(r.year_of_study),
        csvCell(r.team_name),
        csvCell(r.status),
        csvCell(r.created_at),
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
