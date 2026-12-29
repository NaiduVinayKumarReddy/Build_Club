import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth/admin-session";
import { can } from "@/lib/auth/permissions";
import { getMemberSession } from "@/lib/auth/member-jwt";
import { getMemberFilesCollection, isMongoConfigured } from "@/lib/db/mongodb";

function toBuffer(raw: unknown): Buffer {
  if (Buffer.isBuffer(raw)) return raw;
  if (raw && typeof raw === "object" && "buffer" in raw) {
    const bin = raw as { buffer: Uint8Array; position?: number };
    const sliceLen = typeof bin.position === "number" ? bin.position : bin.buffer.byteLength;
    return Buffer.from(bin.buffer.buffer, bin.buffer.byteOffset, sliceLen);
  }
  return Buffer.alloc(0);
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "Invalid file ID." }, { status: 400 });
  }

  const filesCol = await getMemberFilesCollection();
  const fileDoc = await filesCol.findOne({ id });
  if (!fileDoc) {
    return NextResponse.json({ error: "File not found." }, { status: 404 });
  }

  if (fileDoc.kind === "resume") {
    const member = await getMemberSession();
    if (!member) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (member.email !== fileDoc.ownerEmail) {
      const admin = await getAdminSession();
      if (!admin || !can(admin.role, "members", "read")) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }
  }

  const bytes = toBuffer(fileDoc.data);
  const safeName = String(fileDoc.fileName || "file").replace(/["\r\n]/g, "");
  const forceDownload = req.nextUrl.searchParams.get("download") === "1";

  const headers = new Headers();
  headers.set("Content-Type", fileDoc.mimeType || "application/octet-stream");
  headers.set("X-Content-Type-Options", "nosniff");

  if (fileDoc.kind === "avatar") {
    headers.set("Cache-Control", "public, max-age=3600");
  } else {
    headers.set("Cache-Control", "private, no-store, max-age=0");
    const disposition =
      !forceDownload && fileDoc.mimeType === "application/pdf" ? "inline" : "attachment";
    headers.set("Content-Disposition", `${disposition}; filename="${safeName}"`);
  }

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers,
  });
}
