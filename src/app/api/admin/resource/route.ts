import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";
import {
  mutateAdminResource,
  type ResourceName,
} from "@/lib/data/admin-mutations";
import { getAdminSnapshot } from "@/lib/data/repository";
import {
  adminAnnouncementSchema,
  adminApplicationUpdateSchema,
  adminBlogSchema,
  adminComponentSchema,
  adminEventSchema,
  adminGallerySchema,
  adminMemberUpdateSchema,
  adminMessageUpdateSchema,
  adminProjectSchema,
  adminRegistrationUpdateSchema,
  adminRoleCreateSchema,
  adminRoleUpdateSchema,
  adminSettingsUpdateSchema,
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
  "components",
  "members",
  "settings",
];

type SafeParseSchema = {
  safeParse: (v: unknown) => {
    success: boolean;
    data?: Record<string, unknown>;
    error?: { issues: Array<{ message: string }> };
  };
};

const CREATE_SCHEMA_MAP: Partial<Record<ResourceName, SafeParseSchema>> = {
  events: adminEventSchema as unknown as SafeParseSchema,
  projects: adminProjectSchema as unknown as SafeParseSchema,
  team: adminTeamSchema as unknown as SafeParseSchema,
  gallery: adminGallerySchema as unknown as SafeParseSchema,
  blog: adminBlogSchema as unknown as SafeParseSchema,
  announcements: adminAnnouncementSchema as unknown as SafeParseSchema,
  components: adminComponentSchema as unknown as SafeParseSchema,
  adminRoles: adminRoleCreateSchema as unknown as SafeParseSchema,
};

const UPDATE_SCHEMA_MAP: Partial<Record<ResourceName, SafeParseSchema>> = {
  events: adminEventSchema.partial() as unknown as SafeParseSchema,
  projects: adminProjectSchema.partial() as unknown as SafeParseSchema,
  team: adminTeamSchema.partial() as unknown as SafeParseSchema,
  gallery: adminGallerySchema.partial() as unknown as SafeParseSchema,
  blog: adminBlogSchema.partial() as unknown as SafeParseSchema,
  announcements: adminAnnouncementSchema.partial() as unknown as SafeParseSchema,
  components: adminComponentSchema.partial() as unknown as SafeParseSchema,
  members: adminMemberUpdateSchema as unknown as SafeParseSchema,
  adminRoles: adminRoleUpdateSchema as unknown as SafeParseSchema,
  settings: adminSettingsUpdateSchema as unknown as SafeParseSchema,
  registrations: adminRegistrationUpdateSchema as unknown as SafeParseSchema,
  applications: adminApplicationUpdateSchema as unknown as SafeParseSchema,
  messages: adminMessageUpdateSchema as unknown as SafeParseSchema,
};

function revalidatePublicSite() {
  for (const route of [
    "/",
    "/about",
    "/activities",
    "/events",
    "/projects",
    "/team",
    "/gallery",
    "/announcements",
    "/join",
    "/contact",
  ]) {
    try {
      revalidatePath(route);
    } catch {
      // safe in isolated unit/test runs
    }
  }
}

export async function GET() {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.status === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const snapshot = await getAdminSnapshot();
  return NextResponse.json({ session: auth.session, snapshot });
}

export async function POST(req: NextRequest) {
  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.status === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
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

  // Only super_admin may add, update, or remove administrator accounts
  if (resource === "adminRoles" && auth.session.role !== "super_admin") {
    return NextResponse.json(
      { error: "Only super_admin can modify administrator access." },
      { status: 403 }
    );
  }

  if (resource === "settings" && action === "delete") {
    return NextResponse.json(
      { error: "Settings cannot be deleted." },
      { status: 403 }
    );
  }

  let validatedPayload = payload;
  if (action === "create") {
    if (!payload) {
      return NextResponse.json({ error: "Missing payload." }, { status: 400 });
    }
    const validator = CREATE_SCHEMA_MAP[resource];
    if (validator) {
      const check = validator.safeParse(payload);
      if (!check.success) {
        return NextResponse.json(
          { error: check.error?.issues[0]?.message || "Validation failed." },
          { status: 400 }
        );
      }
      validatedPayload = check.data;
    }
  } else if (action === "update") {
    if (!payload) {
      return NextResponse.json({ error: "Missing payload." }, { status: 400 });
    }
    const validator = UPDATE_SCHEMA_MAP[resource];
    if (validator) {
      const check = validator.safeParse(payload);
      if (!check.success) {
        return NextResponse.json(
          { error: check.error?.issues[0]?.message || "Validation failed." },
          { status: 400 }
        );
      }
      validatedPayload = check.data;
    }
  }

  const result = await mutateAdminResource({
    resource,
    action,
    id,
    payload: validatedPayload,
    actorEmail: auth.session.email,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 400 });
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, data: result.data });
}
