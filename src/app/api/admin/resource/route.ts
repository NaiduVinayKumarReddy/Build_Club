import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin-session";
import {
  mutateAdminResource,
  type ResourceName,
} from "@/lib/data/admin-mutations";
import { getAdminSnapshot } from "@/lib/data/repository";
import {
  adminAnnouncementSchema,
  adminBlogSchema,
  adminEventSchema,
  adminGallerySchema,
  adminProjectSchema,
  adminTeamSchema,
} from "@/lib/validations/schemas";

const ALLOWED_RESOURCES: ResourceName[] = [
  "events",
  "registrations",
  "projects",
  "team",
  "gallery",
  "blog",
  "announcements",
  "applications",
  "messages",
  "adminRoles",
  "settings",
];

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const snapshot = await getAdminSnapshot();
  return NextResponse.json({ session, snapshot });
}

export async function POST(req: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: {
    resource?: ResourceName;
    action?: "create" | "update" | "delete";
    id?: string;
    payload?: Record<string, unknown>;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { resource, action, id, payload } = body;
  if (!resource || !ALLOWED_RESOURCES.includes(resource)) {
    return NextResponse.json({ error: "Invalid resource." }, { status: 400 });
  }
  if (!action || !["create", "update", "delete"].includes(action)) {
    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  }

  // Only super_admin may alter admin_roles or delete settings
  if (resource === "adminRoles" && session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Only super_admin can modify administrator access." },
      { status: 403 }
    );
  }

  // Validate full create payloads with Zod where applicable
  if (action === "create" && payload) {
    const schemaMap: Partial<Record<ResourceName, { safeParse: (v: unknown) => { success: boolean; error?: { issues: Array<{ message: string }> } } }>> = {
      events: adminEventSchema,
      projects: adminProjectSchema,
      team: adminTeamSchema,
      gallery: adminGallerySchema,
      blog: adminBlogSchema,
      announcements: adminAnnouncementSchema,
    };
    const validator = schemaMap[resource];
    if (validator) {
      const check = validator.safeParse(payload);
      if (!check.success) {
        return NextResponse.json(
          { error: check.error?.issues[0]?.message || "Validation failed." },
          { status: 400 }
        );
      }
    }
  }

  const result = await mutateAdminResource({ resource, action, id, payload });
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  return NextResponse.json({ ok: true, data: result.data });
}
