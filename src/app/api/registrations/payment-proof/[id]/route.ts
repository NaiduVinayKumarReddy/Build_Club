import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin-session";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { can } from "@/lib/auth/permissions";
import { toBuffer } from "@/lib/data/image-file";
import { paymentProofs } from "@/lib/data/payment-proofs";
import { isMongoConfigured } from "@/lib/db/mongodb";

/**
 * A payment screenshot, for the student who uploaded it and for staff who review registrations.
 * Everyone else gets the same answer as for a file that does not exist.
 */
export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const headers = { "Cache-Control": "private, no-store" };
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503, headers });
  }
  const member = await getMemberSession();
  if (!member) return NextResponse.json({ error: "Unauthorized" }, { status: 401, headers });

  const { id } = await context.params;
  const proof = await (await paymentProofs()).findOne({ id });
  let allowed = proof?.owner_email === member.email.toLowerCase();
  if (proof && !allowed) {
    const admin = await getAdminSession();
    allowed = Boolean(admin && can(admin.role, "registrations", "read"));
  }
  if (!proof || !allowed) {
    return NextResponse.json({ error: "Not found." }, { status: 404, headers });
  }
  return new NextResponse(new Uint8Array(toBuffer(proof.data)), {
    headers: {
      ...headers,
      "Content-Type": proof.mime_type,
      "Content-Disposition": "inline",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex",
    },
  });
}
