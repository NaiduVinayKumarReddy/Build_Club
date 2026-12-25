import {
  getMemberSession,
  isJwtConfigured,
  type MemberSessionUser,
} from "@/lib/auth/member-jwt";
import { getAdminRolesCollection, isMongoConfigured } from "@/lib/db/mongodb";
import type { AdminRole } from "@/lib/types/domain";

export interface AdminSession {
  userId: string;
  email: string;
  fullName: string;
  role: AdminRole;
  isDemo: false;
}

export type AdminAuthResult =
  | { status: "unauthenticated"; reason?: "config" | "missing_session" }
  | { status: "forbidden"; member: MemberSessionUser }
  | { status: "authorized"; session: AdminSession };

export async function getAdminAuthStatus(): Promise<AdminAuthResult> {
  // Fail closed if MongoDB or JWT configuration is absent
  if (!isMongoConfigured() || !isJwtConfigured()) {
    return { status: "unauthenticated", reason: "config" };
  }

  const member = await getMemberSession();
  if (!member) {
    return { status: "unauthenticated", reason: "missing_session" };
  }

  try {
    const rolesCol = await getAdminRolesCollection();
    const roleRow = await rolesCol.findOne({
      email: member.email.trim().toLowerCase(),
      is_active: true,
    });

    if (!roleRow) {
      return { status: "forbidden", member };
    }

    return {
      status: "authorized",
      session: {
        userId: member.id,
        email: member.email,
        fullName: roleRow.full_name || member.name,
        role: roleRow.role,
        isDemo: false,
      },
    };
  } catch {
    // Fail closed on DB errors
    return { status: "unauthenticated", reason: "config" };
  }
}

export async function getAdminSession(): Promise<AdminSession | null> {
  const result = await getAdminAuthStatus();
  return result.status === "authorized" ? result.session : null;
}
