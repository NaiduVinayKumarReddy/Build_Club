import sharp from "sharp";

export type ImageMime = "image/png" | "image/jpeg" | "image/webp" | "image/gif";

const MAX_INPUT_PIXELS = 50_000_000; // refuses decompression bombs

/** Reads the type from the file's first bytes. The name and declared type can be anything. */
export function detectImageMime(buf: Buffer): ImageMime | null {
  if (buf.length < 12) return null;
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return "image/png";
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP") {
    return "image/webp";
  }
  if (/^GIF8[79]a$/.test(buf.toString("ascii", 0, 6))) return "image/gif";
  return null;
}

/**
 * Decodes the file (proving it is a real image), then returns a resized WebP. Re-encoding also
 * drops EXIF data such as the GPS position phones embed in photos. GIFs keep their animation.
 */
export async function optimizeImage(
  buffer: Buffer,
  mime: ImageMime,
  { maxEdge = 2200, quality = 82 } = {}
): Promise<{ data: Buffer; mime: string } | null> {
  try {
    const meta = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
    if (!meta.width || !meta.height) return null;
    if (mime === "image/gif") return { data: buffer, mime };

    const data = await sharp(buffer, { limitInputPixels: MAX_INPUT_PIXELS })
      .rotate()
      .resize({ width: maxEdge, height: maxEdge, fit: "inside", withoutEnlargement: true })
      .webp({ quality })
      .toBuffer();
    return { data, mime: "image/webp" };
  } catch {
    return null;
  }
}

export function sanitizeFileName(raw: string, fallback = "image"): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]+/g, "_").replace(/^_+|_+$/g, "");
  return cleaned.slice(0, 120) || fallback;
}

/** MongoDB returns stored files as its own Binary type. */
export function toBuffer(raw: unknown): Buffer {
  if (Buffer.isBuffer(raw)) return raw;
  if (raw && typeof raw === "object" && "buffer" in raw) {
    const bin = raw as { buffer: Uint8Array; position?: number };
    const length = typeof bin.position === "number" ? bin.position : bin.buffer.byteLength;
    return Buffer.from(bin.buffer.buffer, bin.buffer.byteOffset, length);
  }
  return Buffer.alloc(0);
}
