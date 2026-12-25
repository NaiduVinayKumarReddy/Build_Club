import { NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";

export async function GET() {
  const user = await getMemberSession();
  return NextResponse.json(
    {
      authenticated: Boolean(user),
      user,
    },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    }
  );
}
