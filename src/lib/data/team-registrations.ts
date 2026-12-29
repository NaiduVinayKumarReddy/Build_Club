import { randomInt, randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { paymentProofs } from "@/lib/data/payment-proofs";
import { cleanCustomResponses, isPublicEvent } from "@/lib/data/repository";
import type { MemberSessionUser } from "@/lib/auth/member-jwt";
import type { ClubEvent, EventRegistration, RegistrationPayment } from "@/lib/types/domain";
import { canRegisterNow, getRegistrationState } from "@/lib/utilities/event-time";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import {
  normalizeRoll,
  paymentReferenceKey,
  teamRegistrationSchema,
  teamRules,
} from "@/lib/validations/team-registration";

export type TeamResult =
  | { ok: true; registration: EventRegistration; created: boolean; groupLink?: string | null }
  | { ok: false; status: number; error: string; fieldErrors?: Record<string, string> };

const refuse = (
  status: number,
  error: string,
  fieldErrors?: Record<string, string>
): TeamResult => ({ ok: false, status, error, fieldErrors });

const REUSED_REFERENCE =
  "This transaction reference is already used by another registration. Check it, or contact the club.";

// No 0/O or 1/I, so the code can be read out over the phone
const CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function registrationCode(event: ClubEvent): string {
  const prefix = event.slug.replace(/[^a-z0-9]/gi, "").slice(0, 10).toUpperCase();
  const code = Array.from({ length: 6 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]);
  return `${prefix}-${code.join("")}`;
}

/** What a student may know about their own registration: staff notes and names stay out. */
export function toMemberRegistration(reg: EventRegistration): EventRegistration {
  const visible = { ...reg };
  delete visible.internal_notes;
  delete visible.submission_key;
  if (reg.payment) {
    const payment: RegistrationPayment = { ...reg.payment };
    delete payment.reviewed_by;
    delete payment.history;
    visible.payment = payment;
  }
  return visible;
}

/**
 * Invitation to the event's WhatsApp group. Only for a team that has sent everything the club asked
 * for: not while its payment is refused, it waits for a place or it was cancelled.
 */
export async function teamGroupLink(db: Db, reg: EventRegistration): Promise<string | null> {
  if (reg.status !== "pending" && reg.status !== "confirmed") return null;
  if (reg.payment?.status === "rejected") return null;
  const event = await db
    .collection<ClubEvent>("events")
    .findOne({ id: reg.event_id }, { projection: { whatsapp_url: 1 } });
  return event?.whatsapp_url || null;
}

/** Event a student may currently register a team for, or the reason why not. */
export async function openTeamEvent(
  db: Db,
  eventId: string
): Promise<{ ok: true; event: ClubEvent } | { ok: false; status: number; error: string }> {
  const event = await db
    .collection<ClubEvent>("events")
    .findOne({ id: eventId, ...isPublicEvent() }, { projection: { _id: 0 } });
  if (!event) return { ok: false, status: 404, error: "Event not found." };
  if (!event.team_enabled || event.registration_url) {
    return { ok: false, status: 400, error: "This event does not take team registrations here." };
  }
  const state = getRegistrationState(event);
  if (!canRegisterNow(state)) {
    const error =
      state === "not_open"
        ? "Registration for this event has not opened yet."
        : `Registration for this event is closed.${
            event.payment_enabled
              ? " If you have already paid, contact the club with your transaction reference."
              : ""
          }`;
    return { ok: false, status: 400, error };
  }
  return { ok: true, event };
}

/** Teams holding a place. A team that paid must not find out afterwards that there was no room. */
export async function teamPlacesTaken(db: Db, eventId: string): Promise<number> {
  return db.collection<EventRegistration>("event_registrations").countDocuments({
    event_id: eventId,
    status: { $in: ["pending", "confirmed"] },
  });
}

const duplicateField = (err: unknown): "reference" | "other" | null => {
  const message = err instanceof Error ? err.message : "";
  if (!message.includes("E11000")) return null;
  return message.includes("reference_key") ? "reference" : "other";
};

/**
 * Saves a team. Sending the same attempt again, after a lost reply or at the very same moment,
 * answers with the entry that was saved instead of an error about the reference being in use.
 */
export async function submitTeamRegistration(
  member: MemberSessionUser,
  body: Record<string, unknown>
): Promise<TeamResult> {
  if (!isMongoConfigured()) return refuse(503, "Registration is unavailable right now.");
  const db = await getMongoDb();
  const result = await saveTeam(db, member, body);
  if (result.ok) return { ...result, groupLink: await teamGroupLink(db, result.registration) };
  if (typeof body.submission_key !== "string") return result;
  const saved = await db.collection<EventRegistration>("event_registrations").findOne(
    {
      event_id: String(body.event_id),
      email: member.email.toLowerCase(),
      submission_key: body.submission_key,
    },
    { projection: { _id: 0 } }
  );
  return saved
    ? {
        ok: true,
        registration: toMemberRegistration(saved),
        created: false,
        groupLink: await teamGroupLink(db, saved),
      }
    : result;
}

async function saveTeam(
  db: Db,
  member: MemberSessionUser,
  body: Record<string, unknown>
): Promise<TeamResult> {
  const regs = db.collection<EventRegistration>("event_registrations");
  const email = member.email.toLowerCase();
  const eventId = typeof body.event_id === "string" ? body.event_id : "";

  const existing = await regs.findOne({ event_id: eventId, email }, { projection: { _id: 0 } });
  const correcting = existing?.status === "pending" && existing.payment?.status === "rejected";
  if (existing && !correcting) {
    return refuse(409, "You have already registered a team for this event.");
  }

  const open = await openTeamEvent(db, eventId);
  // A rejected payment can still be corrected after registration closes, while the event is public
  if (!open.ok && !(correcting && open.status === 400)) return refuse(open.status, open.error);
  const event = open.ok
    ? open.event
    : await db.collection<ClubEvent>("events").findOne({ id: eventId }, { projection: { _id: 0 } });
  const rules = event && teamRules(event);
  if (!event || !rules) return refuse(400, "This event does not take team registrations.");

  const paid = Boolean(event.payment_enabled);
  if (paid && !(event.payment_amount && event.payment_qr)) {
    return refuse(400, "Payment for this event is not set up yet. Please try again later.");
  }

  const parsed = teamRegistrationSchema(rules, paid).safeParse(body);
  const custom = cleanCustomResponses(event, body.custom_responses);
  const fieldErrors = {
    ...fieldErrorsFrom(parsed.error?.issues ?? []),
    ...Object.fromEntries(
      Object.entries(custom.errors).map(([id, text]) => [`custom_responses.${id}`, text])
    ),
  };
  if (!parsed.success || Object.keys(fieldErrors).length > 0) {
    return refuse(400, "Some details still need attention.", fieldErrors);
  }
  const data = parsed.data;

  // The form does not open when the event is full. If the last place went while this team was
  // paying, keep the entry and its payment on the waiting list instead of turning it away.
  const full =
    !existing && Boolean(event.capacity) && (await teamPlacesTaken(db, event.id)) >= event.capacity!;

  const proofs = await paymentProofs();
  const now = new Date().toISOString();
  const id = existing?.id ?? `reg-${randomUUID()}`;
  let payment: RegistrationPayment | undefined;

  if (paid) {
    const referenceKey = paymentReferenceKey(data.payment_reference);
    if (await regs.findOne({ "payment.reference_key": referenceKey, id: { $ne: id } })) {
      return refuse(400, REUSED_REFERENCE, { payment_reference: REUSED_REFERENCE });
    }
    const proof = await proofs.findOne(
      {
        id: data.payment_proof_id,
        owner_email: email,
        event_id: event.id,
        registration_id: { $in: [null, id] },
      },
      { projection: { data: 0 } }
    );
    if (!proof) {
      const error = "The payment screenshot is no longer available. Please upload it again.";
      return refuse(400, error, { payment_proof_id: error });
    }
    payment = {
      amount: event.payment_amount!,
      reference: data.payment_reference,
      reference_key: referenceKey,
      proof_id: proof.id,
      proof_name: proof.file_name,
      status: "pending",
      submitted_at: now,
      reviewed_by: null,
      reviewed_at: null,
      rejection_reason: null,
      history: [...(existing?.payment?.history ?? []), { at: now, by: email, action: "submitted" }],
    };
  }

  const leader = data.members[0];
  const details = {
    event_title: event.title,
    user_id: member.id,
    full_name: leader.full_name,
    phone: leader.phone || null,
    email,
    roll_number: leader.roll_number || normalizeRoll(member.rollNumber),
    branch: leader.branch,
    year_of_study: leader.year_of_study,
    team_name: data.team_name,
    team_members: data.members,
    custom_responses: custom.values,
    submission_key: data.submission_key,
    updated_at: now,
    ...(payment && { payment }),
  };

  let saved: EventRegistration;
  try {
    if (existing) {
      const updated = await regs.findOneAndUpdate(
        { id, "payment.status": "rejected" },
        { $set: details },
        { returnDocument: "after", projection: { _id: 0 } }
      );
      if (!updated) return refuse(409, "This registration was just changed. Reload the page.");
      saved = updated as EventRegistration;
    } else {
      saved = {
        id,
        event_id: event.id,
        code: registrationCode(event),
        notes: null,
        status: full ? "waitlisted" : "pending",
        created_at: now,
        ...details,
      };
      await regs.insertOne({ ...saved });
    }
  } catch (err) {
    const duplicate = duplicateField(err);
    if (duplicate === "reference") {
      return refuse(400, REUSED_REFERENCE, { payment_reference: REUSED_REFERENCE });
    }
    if (duplicate === "other") {
      return refuse(409, "You have already registered a team for this event.");
    }
    console.error("[registration] Team could not be saved:", err);
    return refuse(500, "Your registration could not be saved. Please try again.");
  }

  if (payment) {
    await proofs.updateOne(
      { id: payment.proof_id },
      { $set: { registration_id: id }, $unset: { expires_at: "" } }
    );
    // The screenshot that was rejected has been replaced
    await proofs.deleteMany({ registration_id: id, id: { $ne: payment.proof_id } });
  }
  return { ok: true, registration: toMemberRegistration(saved), created: !existing };
}
