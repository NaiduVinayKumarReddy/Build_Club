import { randomUUID } from "node:crypto";
import { ObjectId } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { bumpContentRevision } from "@/lib/data/content-revision";
import type { AdminUserRecord, ClubEvent, EventRegistration } from "@/lib/types/domain";

export type ResourceName =
  | "events"
  | "registrations"
  | "projects"
  | "team"
  | "gallery"
  | "announcements"
  | "journal"
  | "applications"
  | "messages"
  | "adminRoles"
  | "components"
  | "members"
  | "settings";

const MONGO_COLLECTION_MAP: Record<ResourceName, string> = {
  events: "events",
  registrations: "event_registrations",
  projects: "projects",
  team: "team_members",
  gallery: "gallery_items",
  announcements: "announcements",
  journal: "journal_posts",
  applications: "membership_applications",
  messages: "contact_messages",
  adminRoles: "admin_roles",
  components: "cms_components",
  members: "users",
  settings: "club_settings",
};

function sanitizeDocumentPatch(input: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(input)) {
    if (k === "_id" || k === "id" || k.startsWith("$") || k.includes(".")) continue;
    clean[k] = v;
  }
  return clean;
}

interface MutationParams {
  resource: ResourceName;
  action: "create" | "update" | "delete";
  id?: string;
  payload?: Record<string, unknown>;
  /** `updated_at` the editor loaded; a mismatch means someone else saved in between. */
  expectedUpdatedAt?: string;
  actorEmail?: string;
  actorRole?: string;
}

type MutationResult =
  | { ok: true; data: unknown; liveSync?: boolean }
  | { ok: false; error: string; code?: "CONFLICT" };

/** Submissions and accounts never appear on public pages, so they do not trigger a live refresh. */
const PRIVATE_RESOURCES: ResourceName[] = ["applications", "messages", "adminRoles", "members"];

export async function mutateAdminResource(params: MutationParams): Promise<MutationResult> {
  const result = await applyMutation(params);
  if (!result.ok) return result;

  try {
    const db = await getMongoDb();
    await db.collection("admin_audit").insertOne({
      at: new Date().toISOString(),
      actor: params.actorEmail ?? null,
      role: params.actorRole ?? null,
      resource: params.resource,
      action: params.action,
      record_id: params.id ?? (result.data as { id?: unknown } | null)?.id ?? null,
      fields: Object.keys(params.payload ?? {}),
    });
  } catch (err) {
    console.error("[admin] Audit entry could not be written:", err);
  }

  if (PRIVATE_RESOURCES.includes(params.resource)) return result;
  return { ...result, liveSync: await bumpContentRevision() };
}

/** Archiving always unpublishes, publishing always un-archives, and first publish sets the date. */
function applyPublishingRules(
  resource: ResourceName,
  patch: Record<string, unknown>,
  existing: Record<string, unknown> | null
) {
  if (patch.is_archived === true) patch.is_published = false;
  else if (patch.is_published === true) patch.is_archived = false;

  if (resource !== "announcements" && resource !== "journal") return;
  if (patch.is_published === true && !existing?.published_at) {
    patch.published_at = new Date().toISOString();
  }
  if (resource === "journal" && typeof patch.content === "string") {
    const words = patch.content.split(/\s+/).filter(Boolean).length;
    patch.reading_time_minutes = Math.max(1, Math.round(words / 220));
  }
}

async function applyMutation(params: MutationParams): Promise<MutationResult> {
  const { resource, action, id, payload } = params;

  // Fail closed when MongoDB is not configured (never fall back to Demo Mode)
  if (!isMongoConfigured()) {
    return { ok: false, error: "Database connection unavailable." };
  }

  try {
    const db = await getMongoDb();
    const colName = MONGO_COLLECTION_MAP[resource];
    const col = db.collection<Record<string, unknown>>(colName);

    if (resource === "settings") {
      if (action === "delete") {
        return { ok: false, error: "Settings cannot be deleted." };
      }
      const patch = sanitizeDocumentPatch(payload ?? {});
      // Write each toggle separately so two admins switching sections cannot undo each other
      if (patch.sections && typeof patch.sections === "object") {
        for (const [key, value] of Object.entries(patch.sections)) patch[`sections.${key}`] = value;
      }
      delete patch.sections;

      const updated = await col.findOneAndUpdate(
        { id: 1 },
        {
          $set: {
            ...patch,
            id: 1,
            demo_mode_banner: false,
            updated_at: new Date().toISOString(),
          },
        },
        { upsert: true, returnDocument: "after" }
      );
      const doc: Record<string, unknown> = updated ? { ...updated } : { ...patch };
      delete doc._id;
      return { ok: true, data: doc };
    }

    if (resource === "members") {
      if (action === "create") {
        return { ok: false, error: "Member accounts are created automatically on Google sign-in." };
      }
      if (!id) return { ok: false, error: "Missing member ID." };
      const filter = ObjectId.isValid(id) ? { _id: new ObjectId(id) } : { email: id.toLowerCase() };

      if (action === "delete") {
        const res = await col.deleteOne(filter);
        if (res.deletedCount === 0) return { ok: false, error: "Member not found." };
        return { ok: true, data: { id } };
      }

      const patch = sanitizeDocumentPatch(payload ?? {});
      const updated = await col.findOneAndUpdate(
        filter,
        {
          $set: {
            ...patch,
            updatedAt: new Date().toISOString(),
          },
        },
        { returnDocument: "after" }
      );
      if (!updated) return { ok: false, error: "Member not found." };
      const doc: Record<string, unknown> = { ...updated, id: String(updated._id) };
      delete doc._id;
      return { ok: true, data: doc };
    }

    if (action === "create") {
      const now = new Date().toISOString();
      const base = sanitizeDocumentPatch(payload ?? {});
      if (resource === "adminRoles" && typeof base.email === "string") {
        base.email = base.email.trim().toLowerCase();
      }
      if (resource === "events" && typeof base.registered_count !== "number") {
        base.registered_count = 0;
      }
      applyPublishingRules(resource, base, null);
      const prefix = resource === "components" ? "cmp" : resource.slice(0, 3);
      const newRecord: Record<string, unknown> = {
        id: `${prefix}-${randomUUID()}`,
        created_at: now,
        updated_at: now,
        ...base,
      };
      await col.insertOne({ ...newRecord });
      return { ok: true, data: newRecord };
    }

    if (action === "update") {
      if (!id) return { ok: false, error: "Missing record ID." };
      const patch = sanitizeDocumentPatch(payload ?? {});

      if (resource === "adminRoles") {
        const rolesCol = db.collection<AdminUserRecord>(colName);
        const target = await rolesCol.findOne({ id });
        if (!target) return { ok: false, error: "Administrator record not found." };

        const disablingOrDemotingSuperAdmin =
          target.role === "super_admin" &&
          target.is_active &&
          (patch.is_active === false ||
            (typeof patch.role === "string" && patch.role !== "super_admin"));

        if (disablingOrDemotingSuperAdmin) {
          const activeSuperAdmins = await rolesCol.countDocuments({
            role: "super_admin",
            is_active: true,
          });
          if (activeSuperAdmins <= 1) {
            return {
              ok: false,
              error: "Cannot disable or demote the last active super_admin.",
            };
          }
        }
      }

      if (resource === "registrations" && typeof patch.status === "string") {
        const regsCol = db.collection<EventRegistration>(colName);
        const existingReg = await regsCol.findOne({ id });
        if (!existingReg) return { ok: false, error: "Record not found." };

        const updated = await col.findOneAndUpdate(
          { id },
          {
            $set: {
              ...patch,
              updated_at: new Date().toISOString(),
            },
          },
          { returnDocument: "after" }
        );
        if (!updated) return { ok: false, error: "Record not found." };

        const confirmedCount = await regsCol.countDocuments({
          event_id: existingReg.event_id,
          status: "confirmed",
        });
        await db
          .collection<ClubEvent>("events")
          .updateOne({ id: existingReg.event_id }, { $set: { registered_count: confirmedCount } });

        const doc: Record<string, unknown> = { ...updated };
        delete doc._id;
        return { ok: true, data: doc };
      }

      const existing = await col.findOne({ id });
      if (!existing) return { ok: false, error: "Record not found." };
      applyPublishingRules(resource, patch, existing);

      if (resource === "events") {
        const startsAt = ("starts_at" in patch ? patch.starts_at : existing.starts_at) as string | null;
        const endsAt = ("ends_at" in patch ? patch.ends_at : existing.ends_at) as string | null;
        if (startsAt && endsAt && Date.parse(endsAt) < Date.parse(startsAt)) {
          return { ok: false, error: "The event cannot end before it starts." };
        }
      }

      const updated = await col.findOneAndUpdate(
        params.expectedUpdatedAt ? { id, updated_at: params.expectedUpdatedAt } : { id },
        {
          $set: {
            ...patch,
            updated_at: new Date().toISOString(),
          },
        },
        { returnDocument: "after" }
      );
      if (!updated) {
        return {
          ok: false,
          code: "CONFLICT",
          error:
            "Someone else changed this record while you were editing. Copy your changes, reopen it and try again.",
        };
      }
      const doc: Record<string, unknown> = { ...updated };
      delete doc._id;
      return { ok: true, data: doc };
    }

    if (action === "delete") {
      if (!id) return { ok: false, error: "Missing record ID." };

      if (resource === "adminRoles") {
        const rolesCol = db.collection<AdminUserRecord>(colName);
        const target = await rolesCol.findOne({ id });
        if (!target) return { ok: false, error: "Administrator record not found." };
        if (target.role === "super_admin" && target.is_active) {
          const activeSuperAdmins = await rolesCol.countDocuments({
            role: "super_admin",
            is_active: true,
          });
          if (activeSuperAdmins <= 1) {
            return {
              ok: false,
              error: "Cannot remove the last active super_admin.",
            };
          }
        }
      }

      if (resource === "events") {
        const res = await col.deleteOne({ id });
        if (res.deletedCount === 0) {
          return { ok: false, error: "Event not found." };
        }
        // Cascade-delete all student registrations tied to the deleted event
        const regDel = await db
          .collection<EventRegistration>("event_registrations")
          .deleteMany({ event_id: id });
        return { ok: true, data: { id, deletedRegistrations: regDel.deletedCount } };
      }

      if (resource === "registrations") {
        const regsCol = db.collection<EventRegistration>(colName);
        const existingReg = await regsCol.findOne({ id });
        const res = await col.deleteOne({ id });
        if (res.deletedCount === 0) {
          return { ok: false, error: "Record not found." };
        }
        if (existingReg) {
          const confirmedCount = await regsCol.countDocuments({
            event_id: existingReg.event_id,
            status: "confirmed",
          });
          await db
            .collection<ClubEvent>("events")
            .updateOne({ id: existingReg.event_id }, { $set: { registered_count: confirmedCount } });
        }
        return { ok: true, data: { id } };
      }

      const res = await col.deleteOne({ id });
      if (res.deletedCount === 0) {
        return { ok: false, error: "Record not found." };
      }
      return { ok: true, data: { id } };
    }

    return { ok: false, error: "Unsupported action." };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Database error.";
    if (msg.includes("E11000")) {
      return { ok: false, error: "A record with that unique email or slug already exists." };
    }
    console.error(`[admin] ${action} ${resource} failed:`, err);
    return { ok: false, error: "The change could not be saved. Please try again." };
  }
}
