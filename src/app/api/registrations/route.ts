import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { createEventRegistration } from "@/lib/data/repository";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { eventRegistrationSchema } from "@/lib/validations/schemas";

export async function POST(req: NextRequest) {
  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json(
      {
        error: "Please sign in with your @vishnu.edu.in Google account to register.",
        code: "AUTH_REQUIRED",
      },
      { status: 401 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const limit = checkRateLimit(`reg:${member.email}:${ip}`, 12, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: `Too many registration attempts. Please retry in ${limit.retryAfterSeconds}s.`,
      },
      { status: 429 }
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
  const parsed = eventRegistrationSchema.safeParse({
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
      { error: "Please correct the highlighted fields.", fieldErrors },
      { status: 400 }
    );
  }

  const result = await createEventRegistration({
    ...parsed.data,
    email: member.email,
    user_id: member.id,
    nickname: member.nickname,
  });
  if (!result.ok) {
    const status =
      result.code === "DUPLICATE"
        ? 409
        : result.code === "NOT_FOUND"
        ? 404
        : result.code === "CLOSED"
        ? 400
        : result.code === "CONFIG"
        ? 503
        : 400;
    return NextResponse.json({ error: result.error, code: result.code }, { status });
  }

  return NextResponse.json(
    {
      registration: result.data,
      mode: result.mode,
    },
    { status: 201 }
  );
}
