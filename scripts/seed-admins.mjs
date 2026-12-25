import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const INITIAL_ADMINS = [
  {
    email: "26pa5a1212@vishnu.edu.in",
    full_name: "BUILD CLUB Super Admin",
    role: "super_admin",
    is_active: true,
  },
];

async function main() {
  loadEnvLocal();
  const uri = process.env.MONGO_URI?.trim();
  const dbName = process.env.MONGO_DB_NAME?.trim() || "buildclub";
  if (!uri) {
    console.error("Missing MONGO_URI environment variable.");
    process.exit(1);
  }

  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
  await client.connect();
  try {
    const db = client.db(dbName);
    const col = db.collection("admin_roles");
    await col.createIndex({ email: 1 }, { unique: true });

    const now = new Date().toISOString();
    for (const admin of INITIAL_ADMINS) {
      const normalizedEmail = admin.email.trim().toLowerCase();
      await col.updateOne(
        { email: normalizedEmail },
        {
          $set: {
            email: normalizedEmail,
            full_name: admin.full_name,
            role: admin.role,
            is_active: admin.is_active,
            updated_at: now,
          },
          $setOnInsert: {
            id: `adm-${randomUUID()}`,
            user_id: null,
            created_at: now,
          },
        },
        { upsert: true }
      );
      console.log(`Seeded ${admin.role} in ${dbName}.admin_roles: ${normalizedEmail}`);
    }
  } finally {
    await client.close();
  }
}

main().catch((err) => {
  console.error("Seed failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
