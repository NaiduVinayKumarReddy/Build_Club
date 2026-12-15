import { NextResponse } from "next/server";
import { DEMO_COOKIE_NAME } from "@/lib/auth/admin-session";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST() {
  if (isSupabaseConfigured()) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(DEMO_COOKIE_NAME);
  return res;
}
