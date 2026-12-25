import { randomUUID } from "node:crypto";
import { Binary } from "mongodb";
import { NextRequest, NextResponse } from "next/server";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";
import { getCmsMediaCollection, isMongoConfigured } from "@/lib/db/mongodb";

const MAX_CMS_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB

function detectImageMime(
  buf: Buffer
): "image/png" | "image/jpeg" | "image/webp" | "image/gif" | null {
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
  // GIF
  const head6 = buf.subarray(0, 6).toString("ascii");
  if (head6 === "GIF87a" || head6 === "GIF89a") {
    return "image/gif";
  }
  return null;
}

function sanitizeFileName(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 120) || "image";
}

export async function POST(req: NextRequest) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const auth = await getAdminAuthStatus();
  if (auth.status === "unauthenticated") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (auth.status === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const admin = auth.session;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Invalid multipart upload." }, { status: 400 });
  }

  const file = formData.get("file");
  const rawFolder = String(formData.get("folder") ?? "general");
  const folder = ["gallery", "team", "events", "projects", "components", "general"].includes(
    rawFolder
  )
    ? rawFolder
    : "general";

  if (!(file instanceof File) || file.size <= 0) {
    return NextResponse.json({ error: "Please choose an image file to upload." }, { status: 400 });
  }

  if (file.size > MAX_CMS_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "Image must be 5 MB or smaller (PNG, JPG, WEBP, or GIF)." },
      { status: 400 }
    );
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const mime = detectImageMime(buffer);
  if (!mime) {
    return NextResponse.json(
      { error: "Unsupported image format. Upload a valid PNG, JPG, WEBP, or GIF file." },
      { status: 400 }
    );
  }

  const id = `media-${randomUUID()}`;
  const fileName = sanitizeFileName(file.name);
  const mediaCol = await getCmsMediaCollection();

  await mediaCol.insertOne({
    id,
    folder,
    uploadedBy: admin.email,
    fileName,
    mimeType: mime,
    sizeBytes: buffer.length,
    data: new Binary(buffer),
    createdAt: new Date().toISOString(),
  });

  return NextResponse.json({
    ok: true,
    id,
    url: `/api/media/${id}`,
    fileName,
    mimeType: mime,
    sizeBytes: buffer.length,
  });
}
