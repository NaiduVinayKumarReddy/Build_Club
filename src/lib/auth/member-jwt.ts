import { cookies } from "next/headers";
import { jwtVerify, SignJWT } from "jose";

export const ALLOWED_EMAIL_DOMAIN = "vishnu.edu.in";
export const MEMBER_JWT_COOKIE = "bc_member_jwt";
export const OAUTH_STATE_COOKIE = "bc_oauth_state";
export const JWT_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export interface MemberSessionUser {
  id: string;
  email: string;
  name: string;
  picture: string | null;
  role: "member" | "admin";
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

export async function signMemberJwt(user: MemberSessionUser): Promise<string> {
  return await new SignJWT({
    email: user.email,
    name: user.name,
    picture: user.picture,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuer("buildclub-vit")
    .setAudience("buildclub-members")
    .setIssuedAt()
    .setExpirationTime(`${JWT_TTL_SECONDS}s`)
    .sign(getJwtSecretBytes());
}

export async function verifyMemberJwt(
  token: string
): Promise<MemberSessionUser | null> {
  if (!token || !isJwtConfigured()) return null;
  try {
    const { payload } = await jwtVerify(token, getJwtSecretBytes(), {
      issuer: "buildclub-vit",
      audience: "buildclub-members",
    });

    const sub = typeof payload.sub === "string" ? payload.sub : "";
    const email = typeof payload.email === "string" ? payload.email.trim().toLowerCase() : "";
    const name = typeof payload.name === "string" ? payload.name.trim() : "";
    const picture = typeof payload.picture === "string" ? payload.picture : null;
    const role = payload.role === "admin" ? "admin" : "member";

    if (!sub || !name || !isAllowedVishnuEmail(email)) {
      return null;
    }

    return {
      id: sub,
      email,
      name,
      picture,
      role,
    };
  } catch {
    return null;
  }
}

export async function getMemberSession(): Promise<MemberSessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(MEMBER_JWT_COOKIE)?.value;
    if (!token) return null;
    return await verifyMemberJwt(token);
  } catch {
    return null;
  }
}
