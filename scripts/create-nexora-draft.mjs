/**
 * Adds the NEXORA event to the CMS as an unpublished draft with team registration switched on.
 *
 *   node --env-file=.env.local scripts/create-nexora-draft.mjs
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
    team_member_fields: ["full_name", "roll_number", "year_of_study", "branch"],
    payment_enabled: true,
    payment_amount: null,
    payment_qr: "",
    payment_instructions: "",
    payment_confirms: true,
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
        : `NEXORA already exists in "${dbName}". Nothing was changed.`
    );
  } finally {
    await client.close();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
