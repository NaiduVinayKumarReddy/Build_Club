import type { AdminRole } from "@/lib/types/domain";
import type { ResourceName } from "@/lib/data/admin-mutations";

export type AdminAction = "read" | "create" | "update" | "delete";

const READ: AdminAction[] = ["read"];
const REVIEW: AdminAction[] = ["read", "update"];
const EDIT: AdminAction[] = ["read", "create", "update"];
const FULL: AdminAction[] = ["read", "create", "update", "delete"];

const ALL_CLUB_RESOURCES: Partial<Record<ResourceName, AdminAction[]>> = {
  events: FULL,
  registrations: FULL,
  projects: FULL,
  team: FULL,
  gallery: FULL,
  announcements: FULL,
  journal: FULL,
  applications: FULL,
  messages: FULL,
  components: FULL,
  members: FULL,
  settings: EDIT,
  adminRoles: READ,
};

/**
 * Single source of truth for CMS permissions. The API enforces it on every request;
 * the admin UI reads the same table only to hide controls that would be refused.
 */
const ROLE_PERMISSIONS: Record<AdminRole, Partial<Record<ResourceName, AdminAction[]>>> = {
  super_admin: { ...ALL_CLUB_RESOURCES, adminRoles: FULL },
  admin: ALL_CLUB_RESOURCES,
  // Editors publish content but never see student submissions. Deleting an event also
  // deletes its registrations, so editors archive events instead.
  editor: {
    events: EDIT,
    projects: FULL,
    team: FULL,
    gallery: FULL,
    announcements: FULL,
    journal: FULL,
    components: FULL,
    settings: READ,
  },
  // Moderators work the inbox: registrations, applications and messages.
  moderator: {
    registrations: REVIEW,
    applications: REVIEW,
    messages: REVIEW,
    members: READ,
    events: READ,
    settings: READ,
  },
};

export function can(role: AdminRole, resource: ResourceName, action: AdminAction): boolean {
  return ROLE_PERMISSIONS[role]?.[resource]?.includes(action) ?? false;
}

/** Empties every collection the role may not read, so private data never leaves the server. */
export function filterSnapshotForRole<T extends object>(snapshot: T, role: AdminRole): T {
  const visible = { ...snapshot } as Record<string, unknown>;
  for (const key of Object.keys(visible)) {
    if (key !== "settings" && !can(role, key as ResourceName, "read")) visible[key] = [];
  }
  return visible as T;
}
