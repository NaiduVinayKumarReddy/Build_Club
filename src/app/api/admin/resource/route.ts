import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";
import { can, filterSnapshotForRole } from "@/lib/auth/permissions";
import {
  mutateAdminResource,
  type ResourceName,
} from "@/lib/data/admin-mutations";
import { getAdminSnapshot } from "@/lib/data/repository";
import { isCrossOriginRequest } from "@/lib/utilities/request-guard";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import {
  adminAnnouncementSchema,
  adminApplicationUpdateSchema,
  adminComponentSchema,
  adminEventDraftSchema,
  adminEventSchema,
  adminGallerySchema,
  adminJournalSchema,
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
  "announcements",
  "journal",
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
    error?: { issues: Parameters<typeof fieldErrorsFrom>[0] };
  };
};

const CREATE_SCHEMA_MAP: Partial<Record<ResourceName, SafeParseSchema>> = {
  events: adminEventSchema as unknown as SafeParseSchema,
  projects: adminProjectSchema as unknown as SafeParseSchema,
  team: adminTeamSchema as unknown as SafeParseSchema,
  gallery: adminGallerySchema as unknown as SafeParseSchema,
  journal: adminJournalSchema as unknown as SafeParseSchema,
  announcements: adminAnnouncementSchema as unknown as SafeParseSchema,
  components: adminComponentSchema as unknown as SafeParseSchema,
  adminRoles: adminRoleCreateSchema as unknown as SafeParseSchema,
};

const UPDATE_SCHEMA_MAP: Partial<Record<ResourceName, SafeParseSchema>> = {
  // The full event rules run in the mutation, where the stored record is known
  events: adminEventDraftSchema.partial() as unknown as SafeParseSchema,
  projects: adminProjectSchema.partial() as unknown as SafeParseSchema,
  team: adminTeamSchema.partial() as unknown as SafeParseSchema,
  gallery: adminGallerySchema.partial() as unknown as SafeParseSchema,
  journal: adminJournalSchema.partial() as unknown as SafeParseSchema,
  announcements: adminAnnouncementSchema.partial() as unknown as SafeParseSchema,
  components: adminComponentSchema.partial() as unknown as SafeParseSchema,
  members: adminMemberUpdateSchema as unknown as SafeParseSchema,
  adminRoles: adminRoleUpdateSchema as unknown as SafeParseSchema,
  settings: adminSettingsUpdateSchema as unknown as SafeParseSchema,
  registrations: adminRegistrationUpdateSchema as unknown as SafeParseSchema,
  applications: adminApplicationUpdateSchema as unknown as SafeParseSchema,
  messages: adminMessageUpdateSchema as unknown as SafeParseSchema,
};

function invalid(issues: Parameters<typeof fieldErrorsFrom>[0] = []) {
  const fieldErrors = fieldErrorsFrom(issues);
  return NextResponse.json(
    { error: Object.values(fieldErrors)[0] ?? "Some fields are not valid.", fieldErrors },
    { status: 400 }
  );
}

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
    "/journal",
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
  return NextResponse.json(
    { session: auth.session, snapshot: filterSnapshotForRole(snapshot, auth.session.role) },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: NextRequest) {
  if (isCrossOriginRequest(req.headers)) {
    return NextResponse.json({ error: "Cross-origin request refused." }, { status: 403 });
  }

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
    expectedUpdatedAt?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const { resource, action, id, payload, expectedUpdatedAt } = body;
  if (
    (id !== undefined && typeof id !== "string") ||
    (expectedUpdatedAt !== undefined && typeof expectedUpdatedAt !== "string")
  ) {
    return NextResponse.json({ error: "Invalid record reference." }, { status: 400 });
  }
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

  if (!can(auth.session.role, resource, action)) {
    return NextResponse.json(
      { error: `Your ${auth.session.role} role cannot ${action} ${resource}.` },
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
    const isEventDraft = resource === "events" && payload.is_published === false;
    const validator = isEventDraft
      ? (adminEventDraftSchema as unknown as SafeParseSchema)
      : CREATE_SCHEMA_MAP[resource];
    if (validator) {
      const check = validator.safeParse(payload);
      if (!check.success) return invalid(check.error?.issues);
      validatedPayload = check.data;
    }
  } else if (action === "update") {
    if (!payload) {
      return NextResponse.json({ error: "Missing payload." }, { status: 400 });
    }
    const validator = UPDATE_SCHEMA_MAP[resource];
    if (validator) {
      const check = validator.safeParse(payload);
      if (!check.success) return invalid(check.error?.issues);
      // Zod fills defaults even on partial schemas. Keep only the fields that were sent, or
      // toggling one switch would reset the schedule, dates and published state.
      validatedPayload = Object.fromEntries(
        Object.entries(check.data ?? {}).filter(([key]) => key in payload)
      );
    }
  }

  if (resource === "events" && action === "create") {
    const { starts_at, ends_at, registration_opens_at, registration_closes_at } =
      validatedPayload as Record<string, string | null>;
    const fieldErrors: Record<string, string> = {};
    if (starts_at && ends_at && ends_at < starts_at) {
      fieldErrors.ends_at = "The event cannot end before it starts.";
    }
    if (
      registration_opens_at &&
      registration_closes_at &&
      registration_closes_at <= registration_opens_at
    ) {
      fieldErrors.registration_closes_at = "Registration must close after it opens.";
    }
    const [error] = Object.values(fieldErrors);
    if (error) return NextResponse.json({ error, fieldErrors }, { status: 400 });
  }

  const result = await mutateAdminResource({
    resource,
    action,
    id,
    payload: validatedPayload,
    expectedUpdatedAt,
    actorEmail: auth.session.email,
    actorRole: auth.session.role,
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, fieldErrors: result.fieldErrors },
      { status: result.code === "CONFLICT" ? 409 : 400 }
    );
  }

  revalidatePublicSite();
  return NextResponse.json({ ok: true, data: result.data, liveSync: result.liveSync });
}
