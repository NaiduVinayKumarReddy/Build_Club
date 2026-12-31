import { NextRequest, NextResponse } from "next/server";
import { confirmTeamPayment } from "@/lib/data/team-payments";
import { isMongoConfigured } from "@/lib/db/mongodb";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { isCrossOriginRequest } from "@/lib/utilities/request-guard";

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/**
 * Checks Razorpay's signature and registers the team. It needs no session: only the person who
 * paid receives the signature, and a session that ran out must not cost a team its place.
 */
export async function POST(req: NextRequest) {
  if (isCrossOriginRequest(req.headers)) return fail(403, "Cross-origin request refused.");
  if (!isMongoConfigured()) return fail(503, "Registration is unavailable right now.");
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const read = (key: string, prefix: string) => {
    const value = body?.[key];
    return typeof value === "string" && value.startsWith(prefix) && value.length <= 200 ? value : "";
  };
  const orderId = read("razorpay_order_id", "order_");
  const paymentId = read("razorpay_payment_id", "pay_");
  const signature = read("razorpay_signature", "");
  if (!orderId || !paymentId || !signature) return fail(400, "Payment details are missing.");
  if (!checkRateLimit(`verify:${orderId}`, 20, 60_000).allowed) {
    return fail(429, "Too many attempts. Try again in a minute.");
  }

  const result = await confirmTeamPayment({ orderId, paymentId, signature });
  return result.ok
    ? NextResponse.json({
        success: true,
        registration: result.registration,
        groupLink: result.groupLink ?? null,
      })
    : fail(result.status, result.error);
}
