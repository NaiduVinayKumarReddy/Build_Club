import { MongoClient, type Collection, type Db, type Document } from "mongodb";

declare global {
  var __bcMongoClientPromise: Promise<MongoClient> | undefined;
  var __bcMongoIndexesReady: Promise<void> | undefined;
}

export interface MongoMemberUser extends Document {
  googleId: string;
  email: string;
  name: string;
  picture: string | null;
  domain: string;
  role: "member" | "admin";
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

async function ensureIndexes(db: Db): Promise<void> {
  if (!global.__bcMongoIndexesReady) {
    global.__bcMongoIndexesReady = Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("users").createIndex({ googleId: 1 }),
      db
        .collection("membership_applications")
        .createIndex({ email: 1 }, { unique: true }),
      db
        .collection("membership_applications")
        .createIndex({ roll_number: 1 }, { unique: true }),
      db
        .collection("contact_messages")
        .createIndex({ created_at: -1 }),
      db
        .collection("event_registrations")
        .createIndex({ event_id: 1, email: 1 }, { unique: true }),
    ])
      .then(() => undefined)
      .catch(() => {
        global.__bcMongoIndexesReady = undefined;
      });
  }
  await global.__bcMongoIndexesReady;
}

export async function getMongoDb(): Promise<Db> {
  const client = await getMongoClient();
  const db = client.db(getMongoDbName());
  await ensureIndexes(db);
  return db;
}

export async function getUsersCollection(): Promise<Collection<MongoMemberUser>> {
  const db = await getMongoDb();
  return db.collection<MongoMemberUser>("users");
}
