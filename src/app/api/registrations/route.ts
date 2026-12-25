import { NextRequest, NextResponse } from "next/server";
import { createEventRegistration } from "@/lib/data/repository";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { eventRegistrationSchema } from "@/lib/validations/schemas";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const limit = checkRateLimit(`reg:${ip}`, 10, 60_000);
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

  const parsed = eventRegistrationSchema.safeParse(body);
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

  const result = await createEventRegistration(parsed.data);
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
        : 500;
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
