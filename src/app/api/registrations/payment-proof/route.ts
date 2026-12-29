import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { detectImageMime, sanitizeFileName } from "@/lib/data/image-file";
import { storePaymentProof } from "@/lib/data/payment-proofs";
import { openTeamEvent } from "@/lib/data/team-registrations";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import type { EventRegistration } from "@/lib/types/domain";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { isCrossOriginRequest } from "@/lib/utilities/request-guard";

const MAX_PROOF_BYTES = 5 * 1024 * 1024;

const fail = (status: number, error: string) => NextResponse.json({ error }, { status });

/** Stores a payment screenshot privately. It only counts once the registration is submitted. */
export async function POST(req: NextRequest) {
  if (isCrossOriginRequest(req.headers)) return fail(403, "Cross-origin request refused.");
  if (!isMongoConfigured()) return fail(503, "Uploads are unavailable right now.");
  const member = await getMemberSession();
  if (!member) return fail(401, "Your session has ended. Sign in again.");
  const limit = checkRateLimit(`proof:${member.email}`, 12, 60_000);
  if (!limit.allowed) {
    return fail(429, `Too many uploads. Try again in ${limit.retryAfterSeconds} seconds.`);
  }
  // Refuse oversized requests before reading them. The extra room is for the form fields
  if (Number(req.headers.get("content-length")) > MAX_PROOF_BYTES + 100_000) {
    return fail(413, "The screenshot must be 5 MB or smaller.");
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  const eventId = String(form?.get("event_id") ?? "");
  if (!(file instanceof File) || file.size === 0) return fail(400, "Choose a screenshot first.");
  if (file.size > MAX_PROOF_BYTES) return fail(413, "The screenshot must be 5 MB or smaller.");

  const db = await getMongoDb();
  const event = await openTeamEvent(db, eventId);
  if (!event.ok) {
    const correcting = await db.collection<EventRegistration>("event_registrations").findOne({
      event_id: eventId,
      email: member.email.toLowerCase(),
      status: "pending",
      "payment.status": "rejected",
    });
    if (!correcting) return fail(event.status, event.error);
  } else if (!event.event.payment_enabled) {
    return fail(400, "This event has no payment.");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = detectImageMime(buffer);
  if (!mime || mime === "image/gif") return fail(400, "Upload a PNG, JPG or WebP screenshot.");
  const proof = await storePaymentProof({
    ownerEmail: member.email.toLowerCase(),
    eventId,
    fileName: sanitizeFileName(file.name, "screenshot"),
    buffer,
    mime,
  });
  return proof
    ? NextResponse.json({ proof }, { status: 201 })
    : fail(400, "This image is damaged. Take the screenshot again and retry.");
}
