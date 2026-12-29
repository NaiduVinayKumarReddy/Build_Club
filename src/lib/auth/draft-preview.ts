import { getAdminSession } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/permissions";
import type { ResourceName } from "@/lib/data/admin-mutations";

/** Unpublished pages open only for signed-in staff who may edit that kind of content. */
export async function canPreviewDrafts(resource: ResourceName): Promise<boolean> {
  const session = await getAdminSession();
  return session !== null && can(session.role, resource, "update");
}
