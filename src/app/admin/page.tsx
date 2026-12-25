import { forbidden, redirect } from "next/navigation";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminIndexPage() {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (auth.status === "forbidden") {
    forbidden();
  }
  redirect("/admin/dashboard");
}
