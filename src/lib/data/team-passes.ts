import { randomBytes } from "node:crypto";
import type { Db } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import type { ClubEvent, EventRegistration, EventTeamMember } from "@/lib/types/domain";

/** The address is the only key to a pass, so it is long enough that nobody can guess one. */
const TOKEN = /^[A-Za-z0-9_-]{24}$/;

/**
 * Gives an approved team its number and its pass. A team keeps both for good: if the approval is
 * taken back the pass stops working, and it works again when the team is approved again.
 */
export async function ensureTeamPass(db: Db, reg: EventRegistration): Promise<EventRegistration> {
  if (reg.status !== "confirmed" || !reg.team_members?.length || reg.pass) return reg;
  const event = await db.collection<ClubEvent>("events").findOne({ id: reg.event_id });
  const prefix = (event?.slug ?? "team").replace(/[^a-z0-9]/gi, "").slice(0, 10).toUpperCase();
  // The database hands out the numbers, so two reviewers can approve at the same moment
  const counter = await db
    .collection<{ _id: string; value: number }>("counters")
    .findOneAndUpdate(
      { _id: `team-pass:${reg.event_id}` },
      { $inc: { value: 1 } },
      { upsert: true, returnDocument: "after" }
    );
  const pass = {
    team_id: `${prefix}-T${String(counter!.value).padStart(3, "0")}`,
    token: randomBytes(18).toString("base64url"),
    issued_at: new Date().toISOString(),
  };
  const regs = db.collection<EventRegistration>("event_registrations");
  const projection = { _id: 0 } as const;
  const updated = await regs.findOneAndUpdate(
    { id: reg.id, status: "confirmed", pass: { $exists: false } },
    { $set: { pass } },
    { returnDocument: "after", projection }
  );
  return (updated ?? (await regs.findOne({ id: reg.id }, { projection })) ?? reg) as EventRegistration;
}

/** What anybody holding the QR code may see. No phone number, e-mail address, payment or notes. */
export interface TeamPassView {
  valid: boolean;
  teamId: string;
  teamName: string;
  members: Array<Omit<EventTeamMember, "phone">>;
  event: { title: string; dateLabel: string; venue: string };
}

export async function getTeamPass(token: string): Promise<TeamPassView | null> {
  if (!TOKEN.test(token) || !isMongoConfigured()) return null;
  const db = await getMongoDb();
  const reg = await db
    .collection<EventRegistration>("event_registrations")
    .findOne({ "pass.token": token });
  if (!reg?.pass) return null;
  const event = await db.collection<ClubEvent>("events").findOne({ id: reg.event_id });
  const valid = reg.status === "confirmed";
  return {
    valid,
    teamId: reg.pass.team_id,
    teamName: valid ? (reg.team_name ?? "") : "",
    members: valid
      ? (reg.team_members ?? []).map(({ full_name, roll_number, year_of_study, branch }) => ({
          full_name,
          roll_number,
          year_of_study,
          branch,
        }))
      : [],
    event: {
      title: event?.title ?? reg.event_title ?? "",
      dateLabel: event?.event_date_label ?? "",
      venue: event?.venue ?? "",
    },
  };
}
