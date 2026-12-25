import { randomBytes } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_EMAIL_DOMAIN,
  isJwtConfigured,
  OAUTH_STATE_COOKIE,
} from "@/lib/auth/member-jwt";

function getOrigin(req: NextRequest): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const proto = req.headers.get("x-forwarded-proto");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (proto && host) return `${proto}://${host}`;
  if (req.nextUrl.origin && req.nextUrl.origin !== "null") {
    return req.nextUrl.origin;
  }
  return configured || "http://localhost:3000";
}

function sanitizeNextPath(raw: string | null): string {
  if (!raw) return "/";
  return /^\/(?!\/)/.test(raw) ? raw : "/";
}

export async function GET(req: NextRequest) {
  const origin = getOrigin(req);
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();

  if (!clientId || !clientSecret || !isJwtConfigured()) {
    return NextResponse.redirect(
      new URL("/login?error=oauth_not_configured", origin)
    );
  }

  const state = randomBytes(24).toString("base64url");
  const nextPath = sanitizeNextPath(req.nextUrl.searchParams.get("next"));
  const redirectUri = `${origin}/api/auth/callback/google`;

  const authUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  authUrl.searchParams.set("client_id", clientId);
  authUrl.searchParams.set("redirect_uri", redirectUri);
  authUrl.searchParams.set("response_type", "code");
  authUrl.searchParams.set("scope", "openid email profile");
  authUrl.searchParams.set("hd", ALLOWED_EMAIL_DOMAIN);
  authUrl.searchParams.set("prompt", "select_account");
  authUrl.searchParams.set("state", state);

  const response = NextResponse.redirect(authUrl);
  response.cookies.set(
    OAUTH_STATE_COOKIE,
    JSON.stringify({ state, next: nextPath }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: 60 * 10,
    }
  );
  return response;
}
