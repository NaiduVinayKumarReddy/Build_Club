import { forbidden, redirect } from "next/navigation";
import { getAdminAuthStatus, type AdminSession } from "./admin-session";
import { can, filterSnapshotForRole } from "@/lib/auth/permissions";
import type { ResourceName } from "@/lib/data/admin-mutations";
import { getAdminSnapshot } from "@/lib/data/repository";

/** Pass the resource a page manages; roles without read access get the 403 page. */
export async function requireAdminPage(resource?: ResourceName): Promise<{
  session: AdminSession;
  snapshot: Awaited<ReturnType<typeof getAdminSnapshot>>;
}> {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (auth.status === "forbidden" || (resource && !can(auth.session.role, resource, "read"))) {
    forbidden();
  }
  const snapshot = await getAdminSnapshot();
  return {
    session: auth.session,
    snapshot: filterSnapshotForRole(snapshot, auth.session.role),
  };
}
