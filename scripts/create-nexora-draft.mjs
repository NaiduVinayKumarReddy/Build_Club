/**
 * Adds the NEXORA event to the CMS as an unpublished draft with team registration switched on.
 *
 *   node --env-file=.env.local scripts/create-nexora-draft.mjs
 *
 * With --publish it then announces the event, with registration closed and every open detail
 * marked "to be announced". That only touches a NEXORA draft nobody has filled in yet.
 *
 * Only adds: it stops if an event with this address exists and never changes other records.
 * Everything the club still has to decide (date, venue, description, fee, QR code) stays empty.
 */
import { randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { MongoClient } from "mongodb";

export function nexoraDraft(now = new Date().toISOString()) {
  return {
    id: `evt-${randomUUID()}`,
    title: "NEXORA",
    slug: "nexora",
    summary: "",
    description: "",
    category: "Workshop", // the CMS default; choose the right one in the editor
    status: "upcoming",
    registration_status: "closed",
    event_date_label: "",
    starts_at: null,
    ends_at: null,
    mode: "in_person",
    venue: "",
    venue_address: "",
    meeting_url: "",
    eligibility: "",
    capacity: null,
    cover_image: "",
    cover_alt: "",
    gallery: [],
    registration_enabled: true,
    registration_url: "",
    registration_opens_at: null,
    registration_closes_at: null,
    registration_instructions: "",
    team_enabled: true,
    team_min_size: 4,
    team_max_size: 5,
    team_member_fields: ["full_name", "phone", "roll_number", "year_of_study", "branch"],
    payment_enabled: true,
    payment_amount: null,
    payment_qr: "",
    payment_instructions: "",
    payment_confirms: true,
    whatsapp_url: "",
    custom_fields: [],
    schedule: [],
    requirements: [],
    speakers: [],
    organizers: [],
    partners: [],
    resources: [],
    notice: "",
    certificates: "",
    recap: "",
    highlights: [],
    outcomes: "",
    results: [],
    seo_title: "",
    seo_description: "",
    publish_at: null,
    featured: false,
    is_published: false,
    is_archived: false,
    registered_count: 0,
    created_at: now,
    updated_at: now,
  };
}

/** Says only what is known. The cover is a stock photo to be replaced in the CMS. */
export const NEXORA_ANNOUNCEMENT = {
  category: "Hackathon",
  summary: "NEXORA is a team event for groups of 4 to 5 students. More details will be announced soon.",
  description:
    "NEXORA is a team event by Build Club. Each team has 4 to 5 members, and one member registers the whole team.\n\nThe date, venue, registration fee and other details will be announced here.",
  event_date_label: "To be announced",
  venue: "To be announced",
  eligibility: "To be announced",
  cover_image: "/images/event-hackathon.webp",
  is_published: true,
};

/** Returns false when there is no untouched draft to announce. */
export async function announceNexora(db) {
  const now = new Date().toISOString();
  const { modifiedCount } = await db
    .collection("events")
    .updateOne(
      { slug: "nexora", is_published: false, summary: "", description: "", venue: "", cover_image: "" },
      { $set: { ...NEXORA_ANNOUNCEMENT, updated_at: now } }
    );
  if (modifiedCount !== 1) return false;
  // Pages that are open right now pick the event up without a reload
  await db
    .collection("content_state")
    .updateOne({ key: "public" }, { $inc: { revision: 1 }, $set: { updated_at: now } }, { upsert: true });
  await db.collection("admin_audit").insertOne({
    at: now,
    actor: "scripts/create-nexora-draft.mjs",
    role: null,
    resource: "events",
    action: "update",
    record_id: (await db.collection("events").findOne({ slug: "nexora" })).id,
    fields: Object.keys(NEXORA_ANNOUNCEMENT),
  });
  return true;
}

/** Returns false when the event already exists. */
export async function createNexoraDraft(db) {
  const { upsertedCount } = await db
    .collection("events")
    .updateOne({ slug: "nexora" }, { $setOnInsert: nexoraDraft() }, { upsert: true });
  return upsertedCount === 1;
}

async function main() {
  const uri = process.env.MONGO_URI?.trim();
  const dbName = process.env.MONGO_DB_NAME?.trim() || "buildclub";
  if (!uri) {
    console.error("MONGO_URI is not set.");
    process.exit(1);
  }
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  try {
    await client.connect();
    console.log(
      (await createNexoraDraft(client.db(dbName)))
        ? `Added the NEXORA draft to "${dbName}". It is not public yet.`
        : `NEXORA already exists in "${dbName}".`
    );
    if (process.argv.includes("--publish")) {
      console.log(
        (await announceNexora(client.db(dbName)))
          ? "NEXORA is now public. Registration stays closed until the fee and QR code are set."
          : "NEXORA was not published: somebody has already edited it. Publish it in the CMS."
      );
    }
  } finally {
    await client.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
