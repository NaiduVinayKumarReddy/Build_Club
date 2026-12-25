import { NextRequest, NextResponse } from "next/server";
import { getCmsMediaCollection, isMongoConfigured } from "@/lib/db/mongodb";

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
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  if (!isMongoConfigured()) {
    return NextResponse.json({ error: "Database not configured." }, { status: 503 });
  }

  const { id } = await context.params;
  if (!id || id.length > 80) {
    return NextResponse.json({ error: "Invalid media ID." }, { status: 400 });
  }

  const mediaCol = await getCmsMediaCollection();
  const doc = await mediaCol.findOne({ id });
  if (!doc) {
    return NextResponse.json({ error: "Media not found." }, { status: 404 });
  }

  const bytes = toBuffer(doc.data);
  const headers = new Headers();
  headers.set("Content-Type", doc.mimeType || "application/octet-stream");
  headers.set("X-Content-Type-Options", "nosniff");
  headers.set("Cache-Control", "public, max-age=31536000, immutable");

  return new NextResponse(new Uint8Array(bytes), {
    status: 200,
    headers,
  });
}
