import { NextResponse } from "next/server";
import { MEMBER_JWT_COOKIE } from "@/lib/auth/member-jwt";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.set(MEMBER_JWT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  res.cookies.delete("buildclub_demo_session");
  return res;
}
