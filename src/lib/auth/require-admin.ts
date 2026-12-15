import { redirect } from "next/navigation";
import { getAdminSession, type AdminSession } from "./admin-session";
import { getAdminSnapshot } from "@/lib/data/repository";

export async function requireAdminPage(): Promise<{
  session: AdminSession;
  snapshot: Awaited<ReturnType<typeof getAdminSnapshot>>;
}> {
  const session = await getAdminSession();
  if (!session) {
    redirect("/admin/login");
  }
  const snapshot = await getAdminSnapshot();
  return { session, snapshot };
}
