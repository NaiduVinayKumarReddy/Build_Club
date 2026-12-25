import { randomUUID } from "node:crypto";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import type { AdminUserRecord } from "@/lib/types/domain";

export type ResourceName =
  | "events"
  | "registrations"
  | "projects"
  | "team"
  | "gallery"
  | "blog"
  | "announcements"
  | "applications"
  | "messages"
  | "adminRoles"
  | "settings";

const MONGO_COLLECTION_MAP: Record<ResourceName, string> = {
  events: "events",
  registrations: "event_registrations",
  projects: "projects",
  team: "team_members",
  gallery: "gallery_items",
  blog: "blog_posts",
  announcements: "announcements",
  applications: "membership_applications",
  messages: "contact_messages",
  adminRoles: "admin_roles",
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

export async function mutateAdminResource(params: {
  resource: ResourceName;
  action: "create" | "update" | "delete";
  id?: string;
  payload?: Record<string, unknown>;
  actorEmail?: string;
}): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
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

    if (action === "create") {
      const now = new Date().toISOString();
      const base = sanitizeDocumentPatch(payload ?? {});
      if (resource === "adminRoles" && typeof base.email === "string") {
        base.email = base.email.trim().toLowerCase();
      }
      const newRecord: Record<string, unknown> = {
        id: `${resource.slice(0, 3)}-${randomUUID()}`,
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
    return { ok: false, error: msg };
  }
}
