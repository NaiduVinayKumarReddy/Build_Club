import { NextRequest, NextResponse } from "next/server";
import {
  DEMO_COOKIE_NAME,
  signDemoToken,
} from "@/lib/auth/admin-session";
import { getDemoDb } from "@/lib/data/demo-store";
import { isDemoModeEnabled, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";
import { checkRateLimit } from "@/lib/utilities/rate-limit";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const limit = checkRateLimit(`admin-login:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many sign-in attempts. Wait ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: { email?: string; password?: string; demoMode?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (isSupabaseConfigured()) {
    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required." },
        { status: 400 }
      );
    }

    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json(
        { error: "Supabase client unavailable." },
        { status: 500 }
      );
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { error: error?.message || "Invalid administrator credentials." },
        { status: 401 }
      );
    }

    const service = createSupabaseServiceClient() ?? supabase;
    const { data: roleRow } = await service
      .from("admin_roles")
      .select("id, role, is_active")
      .or(`user_id.eq.${data.user.id},email.eq.${email}`)
      .eq("is_active", true)
      .maybeSingle();

    if (!roleRow) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { error: "Your account is authenticated but not authorized in admin_roles." },
        { status: 403 }
      );
    }

    return NextResponse.json({ ok: true, mode: "supabase", role: roleRow.role });
  }

  // Development Demo Mode (explicitly unavailable when Supabase is configured)
  if (!isDemoModeEnabled()) {
    return NextResponse.json(
      { error: "Supabase authentication is not configured and demo mode is disabled." },
      { status: 503 }
    );
  }

  const db = getDemoDb();
  const targetEmail = email || "admin-demo@vishnu.edu.in";
  const matched = db.adminRoles.find(
    (r) => r.email.toLowerCase() === targetEmail && r.is_active
  );
  if (!matched) {
    return NextResponse.json(
      { error: "Use an active demo administrator email (e.g. admin-demo@vishnu.edu.in)." },
      { status: 401 }
    );
  }

  const token = signDemoToken(matched.email);
  const res = NextResponse.json({
    ok: true,
    mode: "demo",
    role: matched.role,
  });
  res.cookies.set(DEMO_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 12,
    secure: process.env.NODE_ENV === "production",
  });
  return res;
}
