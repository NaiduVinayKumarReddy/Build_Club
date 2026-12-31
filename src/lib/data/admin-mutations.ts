import { ensureTeamPass } from "@/lib/data/team-passes";
import { randomUUID } from "node:crypto";
import { ObjectId, type Db, type UpdateFilter } from "mongodb";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { bumpContentRevision } from "@/lib/data/content-revision";
import type {
  AdminUserRecord,
  ClubEvent,
  EventRegistration,
  PaymentStatus,
} from "@/lib/types/domain";
import { eventRuleErrors } from "@/lib/validations/event-rules";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import { adminEventSchema } from "@/lib/validations/schemas";

export type ResourceName =
  | "events"
  | "registrations"
  | "projects"
  | "team"
  | "gallery"
  | "announcements"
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
  | { ok: false; error: string; code?: "CONFLICT"; fieldErrors?: Record<string, string> };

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

  if (resource !== "announcements") return;
  if (patch.is_published === true && !existing?.published_at) {
    patch.published_at = new Date().toISOString();
  }
}

/**
 * Drafts may be incomplete, so the full rules run when an event goes public. Once it is public,
 * only the fields being changed are checked: an older event must not block an unrelated edit.
 */
function checkEventUpdate(
  existing: Record<string, unknown>,
  patch: Record<string, unknown>
): Record<string, string> | null {
  const merged: Partial<ClubEvent> = { ...existing, ...patch };
  const errors = eventRuleErrors(merged);
  if (merged.is_published) {
    const issues = adminEventSchema.safeParse(merged).error?.issues ?? [];
    Object.assign(
      errors,
      fieldErrorsFrom(
        existing.is_published ? issues.filter((i) => String(i.path[0]) in patch) : issues
      )
    );
  }
  return Object.keys(errors).length > 0 ? errors : null;
}

/** Works out what a reviewer's change means for the registration and its payment. */
async function registrationChange(
  db: Db,
  reg: EventRegistration,
  patch: Record<string, unknown>,
  actor: string
): Promise<
  | { error: string; fieldErrors?: Record<string, string> }
  | {
      set: Record<string, unknown>;
      log?: { at: string; by: string; action: PaymentStatus; reason?: string };
    }
> {
  const { payment_decision, rejection_reason, ...set } = patch;
  const decision = payment_decision as PaymentStatus | undefined;
  if (!decision) {
    if (set.status === "confirmed" && reg.payment && reg.payment.status !== "verified") {
      return { error: "Verify the payment before confirming this team." };
    }
    return { set };
  }
  if (!reg.payment) return { error: "This registration has no payment." };
  if (reg.status === "cancelled") return { error: "This registration was cancelled." };
  if (reg.payment.provider === "razorpay") {
    return {
      error:
        "Razorpay has already confirmed this payment. To undo it, refund it in the Razorpay dashboard and cancel the registration here.",
    };
  }
  if (reg.payment.status === decision) return { error: `The payment is already ${decision}.` };

  const now = new Date().toISOString();
  const reason = decision === "rejected" ? String(rejection_reason) : null;
  Object.assign(set, {
    "payment.status": decision,
    "payment.reviewed_by": actor,
    "payment.reviewed_at": now,
    "payment.rejection_reason": reason,
  });
  if (decision === "verified") {
    const event = await db.collection<ClubEvent>("events").findOne({ id: reg.event_id });
    if (event?.payment_confirms !== false && reg.status === "pending") set.status = "confirmed";
  } else if (reg.status === "confirmed") {
    // A place cannot stay confirmed on a payment that is no longer accepted
    set.status = "pending";
  }
  return { set, log: { at: now, by: actor, action: decision, ...(reason && { reason }) } };
}

const PAYMENT_SETTINGS = [
  "payment_enabled",
  "payment_amount",
  "payment_qr",
  "payment_instructions",
  "payment_confirms",
] as const;

/** Where money goes is decided by administrators. Editors may change everything else. */
function changesPaymentSettings(
  patch: Record<string, unknown>,
  existing: Record<string, unknown> | null
): boolean {
  const before = { payment_confirms: true, ...existing } as Record<string, unknown>;
  return PAYMENT_SETTINGS.some((key) => key in patch && (patch[key] || null) !== (before[key] || null));
}
const PAYMENT_SETTINGS_REFUSED = "Only an administrator can change the payment settings.";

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
      if (resource === "events" && params.actorRole === "editor" && changesPaymentSettings(base, null)) {
        return { ok: false, error: PAYMENT_SETTINGS_REFUSED };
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

      if (resource === "registrations") {
        const regsCol = db.collection<EventRegistration>(colName);
        const existingReg = await regsCol.findOne({ id });
        if (!existingReg) return { ok: false, error: "Record not found." };
        const change = await registrationChange(db, existingReg, patch, params.actorEmail ?? "");
        if ("error" in change) return { ok: false, ...change };

        // A decision only holds for the payment the reviewer was looking at
        const seen = existingReg.payment
          ? { "payment.submitted_at": existingReg.payment.submitted_at }
          : {};
        const updated = await regsCol.findOneAndUpdate(
          params.expectedUpdatedAt
            ? { id, ...seen, updated_at: params.expectedUpdatedAt }
            : { id, ...seen },
          {
            $set: { ...change.set, updated_at: new Date().toISOString() },
            ...(change.log && { $push: { "payment.history": change.log } }),
          } as UpdateFilter<EventRegistration>,
          { returnDocument: "after" }
        );
        if (!updated) {
          return {
            ok: false,
            code: "CONFLICT",
            error: "This registration was changed in the meantime. Look at it again before deciding.",
          };
        }

        const confirmedCount = await regsCol.countDocuments({
          event_id: existingReg.event_id,
          status: "confirmed",
        });
        await db
          .collection<ClubEvent>("events")
          .updateOne({ id: existingReg.event_id }, { $set: { registered_count: confirmedCount } });

        // Should this fail, the team still gets its pass when it opens its registration
        const approved = await ensureTeamPass(db, updated).catch((err) => {
          console.error("[registration] Team pass could not be issued:", err);
          return updated;
        });
        const doc: Record<string, unknown> = { ...approved };
        delete doc._id;
        return { ok: true, data: doc };
      }

      const existing = await col.findOne({ id });
      if (!existing) return { ok: false, error: "Record not found." };
      applyPublishingRules(resource, patch, existing);

      if (resource === "events") {
        if (params.actorRole === "editor" && changesPaymentSettings(patch, existing)) {
          return { ok: false, error: PAYMENT_SETTINGS_REFUSED };
        }
        const fieldErrors = checkEventUpdate(existing, patch);
        if (fieldErrors) {
          const messages = [...new Set(Object.values(fieldErrors))];
          const publishing = patch.is_published === true && !existing.is_published;
          return {
            ok: false,
            error: publishing ? `Not ready to publish yet. ${messages.join(" ")}` : messages[0],
            fieldErrors,
          };
        }
        // Links people already shared keep working after a rename
        if (typeof patch.slug === "string" && patch.slug !== existing.slug) {
          const earlier = (existing.previous_slugs as string[] | undefined) ?? [];
          patch.previous_slugs = [...new Set([...earlier, String(existing.slug)])].filter(
            (slug) => slug !== patch.slug
          );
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
        await db.collection("payment_proofs").deleteMany({ event_id: id });
        await db.collection("payment_orders").deleteMany({ event_id: id });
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
          await db.collection("payment_proofs").deleteMany({ registration_id: id });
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
      const bySlug = msg.includes("slug");
      const error = bySlug
        ? "Another page already uses this web address. Choose a different one."
        : "A record with this email already exists.";
      return { ok: false, error, ...(bySlug && { fieldErrors: { slug: error } }) };
    }
    console.error(`[admin] ${action} ${resource} failed:`, err);
    return { ok: false, error: "The change could not be saved. Please try again." };
  }
}
