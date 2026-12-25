import { MongoClient, type Collection, type Db, type Document } from "mongodb";
import type { AdminUserRecord } from "@/lib/types/domain";

declare global {
  var __bcMongoClientPromise: Promise<MongoClient> | undefined;
  var __bcMongoIndexesReadyByDb: Record<string, Promise<void> | undefined> | undefined;
}

export interface MongoMemberUser extends Document {
  googleId: string;
  email: string;
  name: string;
  picture: string | null;
  domain: string;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export function getMongoUri(): string | null {
  const uri = process.env.MONGO_URI?.trim();
  return uri ? uri : null;
}

export function getMongoDbName(): string {
  return process.env.MONGO_DB_NAME?.trim() || "buildclub";
}

export function isMongoConfigured(): boolean {
  return Boolean(getMongoUri());
}

async function getMongoClient(): Promise<MongoClient> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error("MONGO_URI is not configured.");
  }

  if (!global.__bcMongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 8000,
    });
    global.__bcMongoClientPromise = client.connect().catch((err) => {
      global.__bcMongoClientPromise = undefined;
      throw err;
    });
  }

  return global.__bcMongoClientPromise;
}

async function ensureIndexes(db: Db, dbName: string): Promise<void> {
  if (!global.__bcMongoIndexesReadyByDb) {
    global.__bcMongoIndexesReadyByDb = {};
  }
  if (!global.__bcMongoIndexesReadyByDb[dbName]) {
    global.__bcMongoIndexesReadyByDb[dbName] = Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("users").createIndex({ googleId: 1 }),
      db.collection("admin_roles").createIndex({ email: 1 }, { unique: true }),
      db.collection("admin_roles").createIndex({ id: 1 }, { unique: true }),
      db.collection("events").createIndex({ slug: 1 }, { unique: true }),
      db.collection("projects").createIndex({ slug: 1 }, { unique: true }),
      db.collection("blog_posts").createIndex({ slug: 1 }, { unique: true }),
      db.collection("announcements").createIndex({ slug: 1 }, { unique: true }),
      db
        .collection("membership_applications")
        .createIndex({ email: 1 }, { unique: true }),
      db
        .collection("membership_applications")
        .createIndex({ roll_number: 1 }, { unique: true }),
      db.collection("contact_messages").createIndex({ created_at: -1 }),
      db
        .collection("event_registrations")
        .createIndex({ event_id: 1, email: 1 }, { unique: true }),
    ])
      .then(() => undefined)
      .catch(() => {
        if (global.__bcMongoIndexesReadyByDb) {
          global.__bcMongoIndexesReadyByDb[dbName] = undefined;
        }
      });
  }
  await global.__bcMongoIndexesReadyByDb[dbName];
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClient();
  const dbName = getMongoDbName();
  const db = client.db(dbName);
  await ensureIndexes(db, dbName);
  return db;
}

export async function getUsersCollection(): Promise<Collection<MongoMemberUser>> {
  const db = await getMongoDb();
  return db.collection<MongoMemberUser>("users");
}

export async function getAdminRolesCollection(): Promise<
  Collection<AdminUserRecord>
> {
  const db = await getMongoDb();
  return db.collection<AdminUserRecord>("admin_roles");
}
