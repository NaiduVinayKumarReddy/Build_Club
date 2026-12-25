import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { createMembershipApplication, getClubSettings } from "@/lib/data/repository";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { membershipApplicationSchema } from "@/lib/validations/schemas";

export async function POST(req: NextRequest) {
  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json(
      {
        error: "Please sign in with your @vishnu.edu.in Google account before submitting an application.",
        code: "AUTH_REQUIRED",
      },
      { status: 401 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const limit = checkRateLimit(`mem:${member.email}:${ip}`, 10, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Please retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  const settings = await getClubSettings();
  if (!settings.membership_open) {
    return NextResponse.json(
      {
        error: "Membership applications are currently stopped.",
        code: "CLOSED",
      },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const rawBody =
    body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const parsed = membershipApplicationSchema.safeParse({
    ...rawBody,
    email: member.email,
    full_name:
      typeof rawBody.full_name === "string" && rawBody.full_name.trim()
        ? rawBody.full_name
        : member.name,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      { error: "Please check your application details.", fieldErrors },
      { status: 400 }
    );
  }

  const result = await createMembershipApplication({
    ...parsed.data,
    email: member.email,
    user_id: member.id,
  });
  if (!result.ok) {
    const status = result.code === "CONFIG" ? 503 : 500;
    return NextResponse.json({ error: result.error, code: result.code }, { status });
  }

  return NextResponse.json(
    {
      application: result.data,
      replaced: Boolean(result.replaced),
      mode: result.mode,
    },
    { status: result.replaced ? 200 : 201 }
  );
}
