import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import {
  getMemberFilesCollection,
  getMongoDb,
  getUsersCollection,
  isMongoConfigured,
} from "@/lib/db/mongodb";
import { profileUpdateSchema } from "@/lib/validations/schemas";

export async function GET() {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = await getMongoDb();
  const [registrations, application] = await Promise.all([
    db
      .collection("event_registrations")
      .find({ email: member.email })
      .sort({ created_at: -1 })
      .toArray(),
    db.collection("membership_applications").findOne({ email: member.email }),
  ]);

  return NextResponse.json(
    {
      profile: member,
      registrations: registrations.map((r) => ({
        id: String(r.id),
        event_id: String(r.event_id),
        event_title: String(r.event_title ?? r.event_id),
        status: String(r.status),
        created_at: String(r.created_at),
      })),
      application: application
        ? {
            id: String(application.id),
            primary_track: String(application.primary_track),
            status: String(application.status),
            created_at: String(application.created_at),
          }
        : null,
    },
    {
      headers: { "Cache-Control": "no-store, max-age=0" },
    }
  );
}

export async function PUT(req: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const parsed = profileUpdateSchema.safeParse(body);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid profile details.", fieldErrors },
      { status: 400 }
    );
  }

  const data = parsed.data;
  const users = await getUsersCollection();
  const updateSet: Record<string, unknown> = {
    nickname: data.nickname ? data.nickname.trim() : null,
    linkedinUrl: data.linkedinUrl ? data.linkedinUrl.trim() : null,
    bio: data.bio ? data.bio.trim() : null,
    rollNumber: data.rollNumber ? data.rollNumber.trim().toUpperCase() : null,
    branch: data.branch ? data.branch.trim() : null,
    yearOfStudy: data.yearOfStudy || null,
    updatedAt: new Date().toISOString(),
  };

  if (data.useGooglePicture) {
    if (member.customPictureFileId) {
      const filesCol = await getMemberFilesCollection();
      await filesCol.deleteOne({
        id: member.customPictureFileId,
        ownerEmail: member.email,
      });
    }
    updateSet.customPictureFileId = null;
    updateSet.picture = member.googlePicture ?? null;
  }

  await users.updateOne({ email: member.email }, { $set: updateSet });
  const updatedSession = await getMemberSession();

  return NextResponse.json({ ok: true, profile: updatedSession });
}
