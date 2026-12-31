import { Binary, MongoClient, type Collection, type Db, type Document } from "mongodb";
import type { AdminUserRecord, CmsComponentBlock } from "@/lib/types/domain";

declare global {
  var __bcMongoClientPromise: Promise<MongoClient> | undefined;
  var __bcMongoIndexesReadyByDb: Record<string, Promise<void> | undefined> | undefined;
}

export interface MongoMemberUser extends Document {
  googleId: string;
  email: string;
  name: string;
  rollNumber?: string;
  picture: string | null;
  googlePicture?: string | null;
  customPictureFileId?: string | null;
  linkedinUrl?: string | null;
  bio?: string | null;
  resumeFileId?: string | null;
  resumeFileName?: string | null;
  resumeMimeType?: string | null;
  resumeSizeBytes?: number | null;
  resumeUpdatedAt?: string | null;
  domain: string;
  isActive?: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}

export interface MongoMemberFile extends Document {
  id: string;
  ownerEmail: string;
  kind: "avatar" | "resume";
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  data: Binary;
  createdAt: string;
}

export interface MongoCmsMedia extends Document {
  id: string;
  folder: string;
  uploadedBy: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  data: Binary;
  createdAt: string;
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
      db.collection("member_files").createIndex({ id: 1 }, { unique: true }),
      db.collection("member_files").createIndex({ ownerEmail: 1, kind: 1 }),
      db.collection("cms_media").createIndex({ id: 1 }, { unique: true }),
      db.collection("cms_components").createIndex({ id: 1 }, { unique: true }),
      db
        .collection("cms_components")
        .createIndex({ target_page: 1, is_visible: 1, display_order: 1 }),
      db.collection("admin_roles").createIndex({ email: 1 }, { unique: true }),
      db.collection("admin_roles").createIndex({ id: 1 }, { unique: true }),
      db.collection("events").createIndex({ slug: 1 }, { unique: true }),
      db.collection("projects").createIndex({ slug: 1 }, { unique: true }),
      db.collection("announcements").createIndex({ slug: 1 }, { unique: true }),
      db.collection("team_members").createIndex({ is_published: 1, display_order: 1 }),
      db.collection("content_state").createIndex({ key: 1 }, { unique: true }),
      db.collection("admin_audit").createIndex({ at: -1 }),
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
      // One payment can pay for one registration only. Covers just the records that have a payment
      db.collection("event_registrations").createIndex(
        { "payment.reference_key": 1 },
        {
          unique: true,
          partialFilterExpression: { "payment.reference_key": { $type: "string" } },
        }
      ),
      db.collection("event_registrations").createIndex(
        { "pass.token": 1 },
        { unique: true, partialFilterExpression: { "pass.token": { $type: "string" } } }
      ),
      db.collection("payment_orders").createIndex({ order_id: 1 }, { unique: true }),
      db.collection("payment_orders").createIndex({ event_id: 1, "owner.email": 1, status: 1 }),
      db.collection("payment_orders").createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 }),
      db.collection("payment_proofs").createIndex({ id: 1 }, { unique: true }),
      db.collection("payment_proofs").createIndex({ event_id: 1, registration_id: 1 }),
      db.collection("payment_proofs").createIndex({ expires_at: 1 }, { expireAfterSeconds: 0 }),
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

export async function getMemberFilesCollection(): Promise<
  Collection<MongoMemberFile>
> {
  const db = await getMongoDb();
  return db.collection<MongoMemberFile>("member_files");
}

export async function getCmsMediaCollection(): Promise<
  Collection<MongoCmsMedia>
> {
  const db = await getMongoDb();
  return db.collection<MongoCmsMedia>("cms_media");
}

export async function getCmsComponentsCollection(): Promise<
  Collection<CmsComponentBlock>
> {
  const db = await getMongoDb();
  return db.collection<CmsComponentBlock>("cms_components");
}

export async function getAdminRolesCollection(): Promise<
  Collection<AdminUserRecord>
> {
  const db = await getMongoDb();
  return db.collection<AdminUserRecord>("admin_roles");
}
