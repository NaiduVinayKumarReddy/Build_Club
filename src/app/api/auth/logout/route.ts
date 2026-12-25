import { NextResponse } from "next/server";
import { MEMBER_JWT_COOKIE } from "@/lib/auth/member-jwt";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set(MEMBER_JWT_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });
  return response;
}
