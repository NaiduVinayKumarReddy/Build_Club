import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { createContactMessage } from "@/lib/data/repository";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { contactMessageSchema } from "@/lib/validations/schemas";

export async function POST(req: NextRequest) {
  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json(
      {
        error: "Please sign in with your @vishnu.edu.in Google account before sending a message.",
        code: "AUTH_REQUIRED",
      },
      { status: 401 }
    );
  }

  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const limit = checkRateLimit(`contact:${member.email}:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Too many messages sent. Please wait ${limit.retryAfterSeconds}s.` },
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
  const parsed = contactMessageSchema.safeParse({
    ...rawBody,
    email: member.email,
    name:
      typeof rawBody.name === "string" && rawBody.name.trim()
        ? rawBody.name
        : member.name,
  });

  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      { error: "Please check the highlighted fields.", fieldErrors },
      { status: 400 }
    );
  }

  const result = await createContactMessage({
    ...parsed.data,
    email: member.email,
    user_id: member.id,
    nickname: member.nickname,
  });
  if (!result.ok) {
    const status = result.code === "CONFIG" ? 503 : 500;
    return NextResponse.json({ error: result.error, code: result.code }, { status });
  }

  return NextResponse.json(
    { message: result.data, mode: result.mode },
    { status: 201 }
  );
}
