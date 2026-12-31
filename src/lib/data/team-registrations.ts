import { randomInt, randomUUID } from "node:crypto";
import type { Db } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { ensureTeamPass } from "@/lib/data/team-passes";
import { cleanCustomResponses, isPublicEvent } from "@/lib/data/repository";
import type { MemberSessionUser } from "@/lib/auth/member-jwt";
import type { ClubEvent, EventRegistration, RegistrationPayment } from "@/lib/types/domain";
import { canRegisterNow, getRegistrationState } from "@/lib/utilities/event-time";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import {
  normalizeRoll,
  teamRegistrationSchema,
  teamRules,
  type TeamSubmission,
} from "@/lib/validations/team-registration";

export type TeamResult =
  | { ok: true; registration: EventRegistration; created: boolean; groupLink?: string | null }
  | { ok: false; status: number; error: string; fieldErrors?: Record<string, string> };

type Refused = Extract<TeamResult, { ok: false }>;

const refuse = (
  status: number,
  error: string,
  fieldErrors?: Record<string, string>
): Refused => ({ ok: false, status, error, fieldErrors });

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
              ? " If you have already paid, contact the club with your payment ID."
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

export type TeamOwner = { id: string; email: string; roll_number: string };
export type TeamDetails = Pick<TeamSubmission, "submission_key" | "team_name" | "members"> & {
  custom_responses: Record<string, string | boolean>;
};
type CheckedTeam = { event: ClubEvent; existing: EventRegistration | null; team: TeamDetails };

/** Everything that must be right before a team is stored, or asked to pay. */
export async function checkTeam(
  db: Db,
  member: MemberSessionUser,
  body: Record<string, unknown>
): Promise<({ ok: true } & CheckedTeam) | Refused> {
  const eventId = typeof body.event_id === "string" ? body.event_id : "";
  const existing = await db
    .collection<EventRegistration>("event_registrations")
    .findOne({ event_id: eventId, email: member.email.toLowerCase() }, { projection: { _id: 0 } });
  const correcting = existing?.status === "pending" && existing.payment?.status === "rejected";
  if (existing && !correcting) {
    return refuse(409, "You have already registered a team for this event.");
  }

  const open = await openTeamEvent(db, eventId);
  // A rejected payment can still be replaced after registration closes, while the event is public
  if (!open.ok && !(correcting && open.status === 400)) return refuse(open.status, open.error);
  const event = open.ok
    ? open.event
    : await db.collection<ClubEvent>("events").findOne({ id: eventId }, { projection: { _id: 0 } });
  const rules = event && teamRules(event);
  if (!event || !rules) return refuse(400, "This event does not take team registrations.");

  const parsed = teamRegistrationSchema(rules).safeParse(body);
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
  const { submission_key, team_name, members } = parsed.data;
  return {
    ok: true,
    event,
    existing,
    team: { submission_key, team_name, members, custom_responses: custom.values },
  };
}

/** Writes a checked team. With a payment it replaces an entry whose payment was refused. */
export async function storeTeam(
  db: Db,
  input: CheckedTeam & {
    owner: TeamOwner;
    status: EventRegistration["status"];
    payment?: RegistrationPayment;
  }
): Promise<TeamResult> {
  const { event, existing, team, owner, status, payment } = input;
  const regs = db.collection<EventRegistration>("event_registrations");
  const now = new Date().toISOString();
  const leader = team.members[0];
  const details = {
    event_title: event.title,
    user_id: owner.id,
    full_name: leader.full_name,
    phone: leader.phone || null,
    email: owner.email,
    roll_number: leader.roll_number || normalizeRoll(owner.roll_number),
    branch: leader.branch,
    year_of_study: leader.year_of_study,
    team_name: team.team_name,
    team_members: team.members,
    custom_responses: team.custom_responses,
    submission_key: team.submission_key,
    status,
    updated_at: now,
    ...(payment && { payment }),
  };

  let saved: EventRegistration;
  try {
    if (existing) {
      const updated = await regs.findOneAndUpdate(
        { id: existing.id, "payment.status": "rejected" },
        { $set: details },
        { returnDocument: "after", projection: { _id: 0 } }
      );
      if (!updated) return refuse(409, "This registration was just changed. Reload the page.");
      saved = updated as EventRegistration;
    } else {
      saved = {
        id: `reg-${randomUUID()}`,
        event_id: event.id,
        code: registrationCode(event),
        notes: null,
        created_at: now,
        ...details,
      };
      await regs.insertOne({ ...saved });
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes("E11000")) {
      return refuse(409, "You have already registered a team for this event.");
    }
    console.error("[registration] Team could not be saved:", err);
    return refuse(500, "Your registration could not be saved. Please try again.");
  }

  if (saved.status === "confirmed") {
    const confirmed = await regs.countDocuments({ event_id: event.id, status: "confirmed" });
    await db
      .collection<ClubEvent>("events")
      .updateOne({ id: event.id }, { $set: { registered_count: confirmed } });
    // Should this fail, the team still gets its pass when it opens its registration
    saved = await ensureTeamPass(db, saved).catch((err) => {
      console.error("[registration] Team pass could not be issued:", err);
      return saved;
    });
  }
  return { ok: true, registration: saved, created: !existing };
}

/**
 * Saves a team for an event without a fee; paid events go through the payment first. Sending the
 * same attempt again, after a lost reply or at the very same moment, answers with the saved entry.
 */
export async function submitTeamRegistration(
  member: MemberSessionUser,
  body: Record<string, unknown>
): Promise<TeamResult> {
  if (!isMongoConfigured()) return refuse(503, "Registration is unavailable right now.");
  const db = await getMongoDb();
  const result = await saveFreeTeam(db, member, body);
  const saved = result.ok
    ? result.registration
    : typeof body.submission_key === "string"
      ? await db.collection<EventRegistration>("event_registrations").findOne(
          {
            event_id: String(body.event_id),
            email: member.email.toLowerCase(),
            submission_key: body.submission_key,
          },
          { projection: { _id: 0 } }
        )
      : null;
  if (!saved) return result;
  return {
    ok: true,
    registration: toMemberRegistration(saved),
    created: result.ok && result.created,
    groupLink: await teamGroupLink(db, saved),
  };
}

async function saveFreeTeam(
  db: Db,
  member: MemberSessionUser,
  body: Record<string, unknown>
): Promise<TeamResult> {
  const checked = await checkTeam(db, member, body);
  if (!checked.ok) return checked;
  const { event } = checked;
  if (event.payment_enabled) {
    return refuse(400, "This event has a registration fee. Reload the page to pay online.");
  }
  const full =
    Boolean(event.capacity) && (await teamPlacesTaken(db, event.id)) >= event.capacity!;
  return storeTeam(db, {
    ...checked,
    owner: {
      id: member.id,
      email: member.email.toLowerCase(),
      roll_number: member.rollNumber,
    },
    status: full ? "waitlisted" : "pending",
  });
}
