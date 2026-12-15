import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { isDemoModeEnabled, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";
import type { AdminRole } from "@/lib/types/domain";
import { getDemoDb } from "@/lib/data/demo-store";

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isDemo: boolean;
}

const DEMO_COOKIE_NAME = "buildclub_demo_session";

function getDemoSigningSecret(): string {
  // Ephemeral fallback strictly for local dev demo mode when Supabase is unconfigured
  return (
    process.env.DEMO_SESSION_SECRET ||
    `${process.cwd()}-buildclub-local-demo-key`
  );
}

export function signDemoToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ email, exp: Date.now() + 1000 * 60 * 60 * 12 })
  ).toString("base64url");
  const sig = createHmac("sha256", getDemoSigningSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyDemoToken(token: string): { email: string } | null {
  try {
    const [payload, sig] = token.split(".");
    if (!payload || !sig) return null;
    const expectedSig = createHmac("sha256", getDemoSigningSecret())
      .update(payload)
      .digest("base64url");
    const a = Buffer.from(sig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
    const decoded = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf-8")
    ) as { email?: string; exp?: number };
    if (!decoded.email || !decoded.exp || Date.now() > decoded.exp) {
      return null;
    }
    return { email: decoded.email };
  } catch {
    return null;
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user || !user.email) return null;

    const service = createSupabaseServiceClient();
    const client = service ?? supabase;
    const { data: roleRow } = await client
      .from("admin_roles")
      .select("id, email, full_name, role, is_active")
      .or(`user_id.eq.${user.id},email.eq.${user.email}`)
      .eq("is_active", true)
      .maybeSingle();

    if (!roleRow) return null;

    return {
      userId: user.id,
      email: roleRow.email,
      fullName: roleRow.full_name,
      role: roleRow.role as AdminRole,
      isDemo: false,
    };
  }

  if (!isDemoModeEnabled()) return null;

  const cookieStore = await cookies();
  const token = cookieStore.get(DEMO_COOKIE_NAME)?.value;
  if (!token) return null;

  const verified = verifyDemoToken(token);
  if (!verified) return null;

  const db = getDemoDb();
  const matched = db.adminRoles.find(
    (r) => r.email.toLowerCase() === verified.email.toLowerCase() && r.is_active
  );
  if (!matched) return null;

  return {
    userId: matched.id,
    email: matched.email,
    fullName: matched.full_name,
    role: matched.role,
    isDemo: true,
  };
}

export { DEMO_COOKIE_NAME };
