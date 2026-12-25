import { randomUUID } from "node:crypto";
import { Binary } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getMemberSession } from "@/lib/auth/member-jwt";
import {
  getMemberFilesCollection,
  getUsersCollection,
  isMongoConfigured,
} from "@/lib/db/mongodb";

const MAX_AVATAR_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

function detectAvatarMime(buf: Buffer): "image/png" | "image/jpeg" | "image/webp" | null {
  if (buf.length < 12) return null;
  // PNG
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return "image/webp";
  }
  return null;
}

function detectResumeMime(
  buf: Buffer,
  fileName: string
):
  | "application/pdf"
  | "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  | "application/msword"
  | null {
  if (buf.length < 8) return null;
  const lower = fileName.toLowerCase();
  // PDF: %PDF-
  if (buf.subarray(0, 5).toString("ascii") === "%PDF-" && lower.endsWith(".pdf")) {
    return "application/pdf";
  }
  // DOCX: PK\x03\x04
  if (
    buf[0] === 0x50 &&
    buf[1] === 0x4b &&
    buf[2] === 0x03 &&
    buf[3] === 0x04 &&
    lower.endsWith(".docx")
  ) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  // Legacy DOC: D0 CF 11 E0 A1 B1 1A E1
  if (
    buf[0] === 0xd0 &&
    buf[1] === 0xcf &&
    buf[2] === 0x11 &&
    buf[3] === 0xe0 &&
    buf[4] === 0xa1 &&
    buf[5] === 0xb1 &&
    buf[6] === 0x1a &&
    buf[7] === 0xe1 &&
    lower.endsWith(".doc")
  ) {
    return "application/msword";
  }
  return null;
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 120) || "file";
}

export async function POST(req: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 });
  }

  const kind = formData.get("kind");
  const file = formData.get("file");

  if (kind !== "avatar" && kind !== "resume") {
    return NextResponse.json({ error: "Unsupported upload type." }, { status: 400 });
  }
  if (!(file instanceof File) || file.size <= 0) {
    return NextResponse.json({ error: "Please choose a valid file to upload." }, { status: 400 });
  }

  if (kind === "avatar" && file.size > MAX_AVATAR_BYTES) {
    return NextResponse.json(
      { error: "Profile picture must be 2 MB or smaller (PNG, JPG, or WEBP)." },
      { status: 400 }
    );
  }
  if (kind === "resume" && file.size > MAX_RESUME_BYTES) {
    return NextResponse.json(
      { error: "Resume file must be 5 MB or smaller (PDF, DOC, or DOCX)." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const safeName = sanitizeFileName(file.name);
  const detectedMime =
    kind === "avatar"
      ? detectAvatarMime(buffer)
      : detectResumeMime(buffer, safeName);

  if (!detectedMime) {
    return NextResponse.json(
      {
        error:
          kind === "avatar"
            ? "Unsupported image format. Please upload a PNG, JPG, or WEBP image."
            : "Unsupported resume format. Please upload a PDF, DOC, or DOCX file.",
      },
      { status: 400 }
    );
  }

  const filesCol = await getMemberFilesCollection();
  const usersCol = await getUsersCollection();
  const fileId = `file-${randomUUID()}`;
  const now = new Date().toISOString();

  await filesCol.insertOne({
    id: fileId,
    ownerEmail: member.email,
    kind,
    fileName: safeName,
    mimeType: detectedMime,
    sizeBytes: buffer.length,
    data: new Binary(buffer),
    createdAt: now,
  });

  // Remove older file of the same kind for this member
  await filesCol.deleteMany({
    ownerEmail: member.email,
    kind,
    id: { $ne: fileId },
  });

  if (kind === "avatar") {
    await usersCol.updateOne(
      { email: member.email },
      {
        $set: {
          customPictureFileId: fileId,
          picture: `/api/profile/files/${fileId}`,
          updatedAt: now,
        },
      }
    );
  } else {
    await usersCol.updateOne(
      { email: member.email },
      {
        $set: {
          resumeFileId: fileId,
          resumeFileName: safeName,
          resumeMimeType: detectedMime,
          resumeSizeBytes: buffer.length,
          resumeUpdatedAt: now,
          updatedAt: now,
        },
      }
    );
  }

  const updatedProfile = await getMemberSession();
  return NextResponse.json({
    ok: true,
    fileId,
    profile: updatedProfile,
  });
}

export async function DELETE(req: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const member = await getMemberSession();
  if (!member) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const kind = req.nextUrl.searchParams.get("kind");
  if (kind !== "avatar" && kind !== "resume") {
    return NextResponse.json({ error: "Specify kind=avatar or kind=resume." }, { status: 400 });
  }

  const filesCol = await getMemberFilesCollection();
  const usersCol = await getUsersCollection();
  const now = new Date().toISOString();

  await filesCol.deleteMany({ ownerEmail: member.email, kind });

  if (kind === "avatar") {
    const existingDoc = await usersCol.findOne({ email: member.email });
    const rawGooglePic =
      typeof existingDoc?.googlePicture === "string" &&
      existingDoc.googlePicture &&
      !existingDoc.googlePicture.startsWith("/api/profile/files/")
        ? existingDoc.googlePicture
        : typeof member.googlePicture === "string" &&
          member.googlePicture &&
          !member.googlePicture.startsWith("/api/profile/files/")
        ? member.googlePicture
        : null;

    await usersCol.updateOne(
      { email: member.email },
      {
        $set: {
          customPictureFileId: null,
          picture: rawGooglePic,
          updatedAt: now,
        },
      }
    );
  } else {
    await usersCol.updateOne(
      { email: member.email },
      {
        $set: {
          resumeFileId: null,
          resumeFileName: null,
          resumeMimeType: null,
          resumeSizeBytes: null,
          resumeUpdatedAt: null,
          updatedAt: now,
        },
      }
    );
  }

  const updatedProfile = await getMemberSession();
  return NextResponse.json({ ok: true, profile: updatedProfile });
}
