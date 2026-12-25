import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  ALLOWED_EMAIL_DOMAIN,
  deriveRollNumberFromEmail,
  isAllowedVishnuEmail,
  JWT_TTL_SECONDS,
  MEMBER_JWT_COOKIE,
  OAUTH_STATE_COOKIE,
  signMemberJwt,
} from "@/lib/auth/member-jwt";
import { getUsersCollection, isMongoConfigured } from "@/lib/db/mongodb";

interface GoogleTokenResponse {
  access_token?: string;
  id_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  sub?: string;
  email?: string;
  email_verified?: boolean;
  name?: string;
  picture?: string;
  hd?: string;
}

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

function statesMatch(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function loginErrorRedirect(origin: string, code: string) {
  const res = NextResponse.redirect(
    new URL(`/?auth_error=${encodeURIComponent(code)}`, origin)
  );
  res.cookies.delete(OAUTH_STATE_COOKIE);
  return res;
}

export async function GET(req: NextRequest) {
  const origin = getOrigin(req);
  const oauthError = req.nextUrl.searchParams.get("error");
  if (oauthError) {
    return loginErrorRedirect(origin, oauthError);
  }

  const code = req.nextUrl.searchParams.get("code");
  const returnedState = req.nextUrl.searchParams.get("state");
  const rawStateCookie = req.cookies.get(OAUTH_STATE_COOKIE)?.value;

  if (!code || !returnedState || !rawStateCookie) {
    return loginErrorRedirect(origin, "invalid_state");
  }

  let storedState = "";
  let nextPath = "/";
  try {
    const parsed = JSON.parse(rawStateCookie) as { state?: string; next?: string };
    storedState = typeof parsed.state === "string" ? parsed.state : "";
    if (typeof parsed.next === "string" && /^\/(?!\/)/.test(parsed.next)) {
      nextPath = parsed.next;
    }
  } catch {
    return loginErrorRedirect(origin, "invalid_state");
  }

  if (!storedState || !statesMatch(returnedState, storedState)) {
    return loginErrorRedirect(origin, "invalid_state");
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret || !isMongoConfigured()) {
    return loginErrorRedirect(origin, "oauth_not_configured");
  }

  try {
    const redirectUri = `${origin}/api/auth/callback/google`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
    });

    if (!tokenRes.ok) {
      return loginErrorRedirect(origin, "oauth_token_failed");
    }

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenData.access_token) {
      return loginErrorRedirect(origin, "oauth_token_failed");
    }

    const profileRes = await fetch(
      "https://openidconnect.googleapis.com/v1/userinfo",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
        cache: "no-store",
      }
    );

    if (!profileRes.ok) {
      return loginErrorRedirect(origin, "oauth_profile_failed");
    }

    const profile = (await profileRes.json()) as GoogleUserInfo;
    const email = profile.email?.trim().toLowerCase() ?? "";
    const googleId = profile.sub?.trim() ?? "";

    if (!email || !googleId || !profile.email_verified) {
      return loginErrorRedirect(origin, "email_unverified");
    }

    if (!isAllowedVishnuEmail(email, profile.hd)) {
      return loginErrorRedirect(origin, "domain_not_allowed");
    }

    const displayName =
      profile.name?.trim() || email.split("@")[0].replace(/[._-]+/g, " ");
    const googlePicture = profile.picture ?? null;
    const now = new Date().toISOString();

    const users = await getUsersCollection();
    const existingUser = await users.findOne({ email });
    const effectivePicture = existingUser?.customPictureFileId
      ? `/api/profile/files/${existingUser.customPictureFileId}`
      : googlePicture;

    const updatedUser = await users.findOneAndUpdate(
      { email },
      {
        $set: {
          googleId,
          email,
          name: displayName,
          rollNumber: deriveRollNumberFromEmail(email),
          googlePicture,
          picture: effectivePicture,
          domain: ALLOWED_EMAIL_DOMAIN,
          lastLoginAt: now,
          updatedAt: now,
        },
        $setOnInsert: {
          isActive: true,
          createdAt: now,
        },
      },
      {
        upsert: true,
        returnDocument: "after",
      }
    );

    if (updatedUser && updatedUser.isActive === false) {
      return loginErrorRedirect(origin, "account_disabled");
    }

    const sessionId = updatedUser?._id ? String(updatedUser._id) : googleId;

    const jwt = await signMemberJwt({
      id: sessionId,
      email,
      name: displayName,
      picture: effectivePicture,
    });

    const response = NextResponse.redirect(new URL(nextPath, origin));
    response.cookies.delete(OAUTH_STATE_COOKIE);
    response.cookies.set(MEMBER_JWT_COOKIE, jwt, {
      httpOnly: true,
      sameSite: "lax",
      secure: origin.startsWith("https://"),
      path: "/",
      maxAge: JWT_TTL_SECONDS,
    });
    return response;
  } catch {
    return loginErrorRedirect(origin, "oauth_failed");
  }
}
