import { NextResponse } from "next/server";

export async function POST() {
  return NextResponse.json(
    {
      error:
        "Password sign-in has been removed. Admins must sign in with an authorized @vishnu.edu.in Google account.",
    },
    { status: 410 }
  );
}
