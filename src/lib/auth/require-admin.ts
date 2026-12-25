import { forbidden, redirect } from "next/navigation";
import { getAdminAuthStatus, type AdminSession } from "./admin-session";
import { getAdminSnapshot } from "@/lib/data/repository";

export async function requireAdminPage(): Promise<{
  session: AdminSession;
  snapshot: Awaited<ReturnType<typeof getAdminSnapshot>>;
}> {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (auth.status === "forbidden") {
    forbidden();
  }
  const snapshot = await getAdminSnapshot();
  return { session: auth.session, snapshot };
}
