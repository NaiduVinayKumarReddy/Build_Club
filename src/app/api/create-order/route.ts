import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { startTeamPayment } from "@/lib/data/team-payments";
import { publicKeyId } from "@/lib/payments/razorpay";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { isCrossOriginRequest } from "@/lib/utilities/request-guard";

/**
 * Opens a Razorpay order for a team. The fee comes from the event in the CMS: an amount sent by
 * the browser is ignored, or a team could choose its own price.
 */
export async function POST(req: NextRequest) {
  if (isCrossOriginRequest(req.headers)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }
  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json(
      { error: "Your session has ended. Sign in again to pay; your answers are kept." },
      { status: 401 }
    );
  }
  const limit = checkRateLimit(`order:${member.email}`, 15, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many attempts. Try again in ${limit.retryAfterSeconds} seconds.` },
      { status: 429 }
    );
  }
  const body: unknown = await req.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const result = await startTeamPayment(member, body as Record<string, unknown>);
  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, fieldErrors: result.fieldErrors },
      { status: result.status }
    );
  }
  return "order" in result
    ? NextResponse.json({ ...result.order, key_id: publicKeyId() }, { status: 201 })
    : NextResponse.json({ registration: result.registration, groupLink: result.groupLink });
}
