import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";
import {
  getAdminRolesCollection,
  getUsersCollection,
  isMongoConfigured,
} from "@/lib/db/mongodb";
import type { AdminRole } from "@/lib/types/domain";

export const ALLOWED_EMAIL_DOMAIN = "vishnu.edu.in";
export const MEMBER_JWT_COOKIE = "bc_member_jwt";
export const OAUTH_STATE_COOKIE = "bc_oauth_state";
export const JWT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface MemberJwtIdentity {
  id: string;
  email: string;
  name: string;
  picture: string | null;
}

export interface MemberSessionUser extends MemberJwtIdentity {
  role: "member" | AdminRole;
  rollNumber: string;
  googlePicture: string | null;
  customPictureFileId: string | null;
  linkedinUrl: string | null;
  bio: string | null;
  resumeFileId: string | null;
  resumeFileName: string | null;
  resumeSizeBytes: number | null;
  resumeUpdatedAt: string | null;
}

export function deriveRollNumberFromEmail(email: string): string {
  const localPart = email.trim().split("@")[0] ?? "";
  return localPart.toUpperCase();
}

function getJwtSecretBytes(): Uint8Array {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET must be configured with at least 16 characters.");
  }
  return new TextEncoder().encode(secret);
}

export function isJwtConfigured(): boolean {
  const secret = process.env.JWT_SECRET?.trim();
  return Boolean(secret && secret.length >= 16);
}

export function isAllowedVishnuEmail(
  email: string,
  hostedDomain?: string | null
): boolean {
  const normalized = email.trim().toLowerCase();
  const parts = normalized.split("@");
  if (parts.length !== 2 || !parts[0] || parts[1] !== ALLOWED_EMAIL_DOMAIN) {
    return false;
  }
  if (hostedDomain && hostedDomain.trim().toLowerCase() !== ALLOWED_EMAIL_DOMAIN) {
    return false;
  }
  return true;
}

/**
 * Signs only identity claims. Roles and profile fields are always read live from MongoDB per request.
 */
export async function signMemberJwt(identity: MemberJwtIdentity): Promise<string> {
  return await new SignJWT({
    email: identity.email.trim().toLowerCase(),
    name: identity.name.trim(),
    picture: identity.picture,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(identity.id)
    .setIssuer("buildclub-vit")
    .setAudience("buildclub-members")
    .setIssuedAt()
    .setExpirationTime(`${JWT_TTL_SECONDS}s`)
    .sign(getJwtSecretBytes());
}

/**
 * Verifies the cryptographic JWT signature & identity domain, ignoring any role claim.
 */
export async function verifyMemberJwt(
  token: string
): Promise<MemberJwtIdentity | null> {
  if (!token || !isJwtConfigured()) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      issuer: "buildclub-vit",
      audience: "buildclub-members",
    });

    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const email =
      typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const picture = typeof payload.picture === "string" ? payload.picture : null;

    if (!sub || !name || !isAllowedVishnuEmail(email)) {
      return null;
    }

    return {
      id: sub,
      email,
      name,
      picture,
    };
  } catch {
    return null;
  }
}

export async function resolveMemberIdentityFromCookie(): Promise<MemberJwtIdentity | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(MEMBER_JWT_COOKIE)?.value;
    if (!token) return null;
    return await verifyMemberJwt(token);
  } catch {
    return null;
  }
}

export async function getMemberSession(): Promise<MemberSessionUser | null> {
  if (!isMongoConfigured() || !isJwtConfigured()) return null;

  const identity = await resolveMemberIdentityFromCookie();
  if (!identity) return null;

  try {
    const [usersCol, rolesCol] = await Promise.all([
      getUsersCollection(),
      getAdminRolesCollection(),
    ]);

    const [userDoc, roleDoc] = await Promise.all([
      usersCol.findOne({ email: identity.email }),
      rolesCol.findOne({ email: identity.email, is_active: true }),
    ]);

    if (!userDoc || userDoc.isActive === false) {
      return null;
    }

    const googlePicture =
      typeof userDoc.googlePicture === "string" &&
      userDoc.googlePicture &&
      !userDoc.googlePicture.startsWith("/api/profile/files/")
        ? userDoc.googlePicture
        : typeof userDoc.picture === "string" &&
          userDoc.picture &&
          !userDoc.picture.startsWith("/api/profile/files/")
        ? userDoc.picture
        : typeof identity.picture === "string" &&
          identity.picture &&
          !identity.picture.startsWith("/api/profile/files/")
        ? identity.picture
        : null;
    const customPictureFileId = userDoc.customPictureFileId ?? null;
    const effectivePicture = customPictureFileId
      ? `/api/profile/files/${customPictureFileId}`
      : googlePicture;

    return {
      id: String(userDoc._id),
      email: identity.email,
      name: userDoc.name || identity.name,
      rollNumber: deriveRollNumberFromEmail(identity.email),
      picture: effectivePicture,
      googlePicture,
      customPictureFileId,
      linkedinUrl: userDoc.linkedinUrl?.trim() || null,
      bio: userDoc.bio?.trim() || null,
      resumeFileId: userDoc.resumeFileId ?? null,
      resumeFileName: userDoc.resumeFileName ?? null,
      resumeSizeBytes:
        typeof userDoc.resumeSizeBytes === "number" ? userDoc.resumeSizeBytes : null,
      resumeUpdatedAt: userDoc.resumeUpdatedAt ?? null,
      role: roleDoc ? roleDoc.role : "member",
    };
  } catch {
    return null;
  }
}
