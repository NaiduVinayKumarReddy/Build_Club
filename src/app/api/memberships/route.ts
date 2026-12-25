import { NextRequest, NextResponse } from "next/server";
import { createMembershipApplication } from "@/lib/data/repository";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import { membershipApplicationSchema } from "@/lib/validations/schemas";

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    req.headers.get("x-real-ip") ||
    "local";

  const limit = checkRateLimit(`mem:${ip}`, 8, 60_000);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit reached. Please retry in ${limit.retryAfterSeconds}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = membershipApplicationSchema.safeParse(body);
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

  const result = await createMembershipApplication(parsed.data);
  if (!result.ok) {
    const status =
      result.code === "DUPLICATE" ? 409 : result.code === "CONFIG" ? 503 : 500;
    return NextResponse.json({ error: result.error, code: result.code }, { status });
  }

  return NextResponse.json(
    { application: result.data, mode: result.mode },
    { status: 201 }
  );
}
