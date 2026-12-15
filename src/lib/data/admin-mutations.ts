import { randomUUID } from "node:crypto";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";
import { getDemoDb, persistDemoDb, type DemoDatabase } from "./demo-store";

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

const SUPABASE_TABLE_MAP: Record<ResourceName, string> = {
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

export async function mutateAdminResource(params: {
  resource: ResourceName;
  action: "create" | "update" | "delete";
  id?: string;
  payload?: Record<string, unknown>;
}): Promise<{ ok: true; data: unknown } | { ok: false; error: string }> {
  const { resource, action, id, payload } = params;

  if (isSupabaseConfigured()) {
    const client =
      createSupabaseServiceClient() ?? (await createSupabaseServerClient());
    if (!client) {
      return { ok: false, error: "Supabase connection unavailable." };
    }
    const table = SUPABASE_TABLE_MAP[resource];

    if (resource === "settings" && action === "update") {
      const { data, error } = await client
        .from(table)
        .upsert({ id: 1, ...(payload ?? {}), updated_at: new Date().toISOString() })
        .select("*")
        .single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, data };
    }

    if (action === "create") {
      const { data, error } = await client
        .from(table)
        .insert(payload ?? {})
        .select("*")
        .single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, data };
    }

    if (action === "update") {
      if (!id) return { ok: false, error: "Missing record ID." };
      const { data, error } = await client
        .from(table)
        .update(payload ?? {})
        .eq("id", id)
        .select("*")
        .single();
      if (error) return { ok: false, error: error.message };
      return { ok: true, data };
    }

    if (action === "delete") {
      if (!id) return { ok: false, error: "Missing record ID." };
      const { error } = await client.from(table).delete().eq("id", id);
      if (error) return { ok: false, error: error.message };
      return { ok: true, data: { id } };
    }
  }

  // Development / Demo Mode
  const db = getDemoDb();

  if (resource === "settings" && action === "update") {
    db.settings = { ...db.settings, ...(payload ?? {}) };
    persistDemoDb(db);
    return { ok: true, data: db.settings };
  }

  type CollectionKey = Exclude<keyof DemoDatabase, "settings">;
  const collection = db[resource as CollectionKey] as unknown as Array<
    Record<string, unknown> & { id: string }
  >;
  if (!Array.isArray(collection)) {
    return { ok: false, error: "Invalid resource collection." };
  }

  if (action === "create") {
    const newRecord = {
      id: `${resource.slice(0, 3)}-${randomUUID().slice(0, 8)}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      ...(payload ?? {}),
    };
    collection.unshift(newRecord);
    persistDemoDb(db);
    return { ok: true, data: newRecord };
  }

  if (action === "update") {
    if (!id) return { ok: false, error: "Missing record ID." };
    const idx = collection.findIndex((item) => item.id === id);
    if (idx === -1) return { ok: false, error: "Record not found." };
    collection[idx] = {
      ...collection[idx],
      ...(payload ?? {}),
      updated_at: new Date().toISOString(),
    };
    persistDemoDb(db);
    return { ok: true, data: collection[idx] };
  }

  if (action === "delete") {
    if (!id) return { ok: false, error: "Missing record ID." };
    const next = collection.filter((item) => item.id !== id);
    (db[resource as CollectionKey] as unknown) = next;
    persistDemoDb(db);
    return { ok: true, data: { id } };
  }

  return { ok: false, error: "Unsupported action." };
}
