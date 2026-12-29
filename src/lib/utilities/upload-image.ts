export type UploadFolder =
  | "gallery"
  | "team"
  | "events"
  | "projects"
  | "journal"
  | "components"
  | "general";

export const IMAGE_ACCEPT = "image/png,image/jpeg,image/webp,image/gif";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const MAX_ORIGINAL_BYTES = 40 * 1024 * 1024;
const SHRINK_ABOVE_BYTES = 1.5 * 1024 * 1024;
const MAX_EDGE = 2200;

/** Phone photos are often over the 5 MB limit, so large ones are resized before they are sent. */
async function shrink(file: File): Promise<File> {
  if (file.size <= SHRINK_ABOVE_BYTES || file.type === "image/gif") return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/webp", 0.9));
    return blob && blob.size < file.size
      ? new File([blob], file.name.replace(/\.\w+$/, ".webp"), { type: blob.type })
      : file;
  } catch {
    return file;
  }
}

/** Uploads one image and resolves with its address. Rejects with a message to show as it is. */
export async function uploadImage(
  original: File,
  folder: UploadFolder,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!IMAGE_ACCEPT.split(",").includes(original.type)) {
    throw new Error("Only PNG, JPG, WEBP and GIF images can be uploaded.");
  }
  if (original.size > MAX_ORIGINAL_BYTES) throw new Error("This image is larger than 40 MB.");
  const file = await shrink(original);
  if (file.size > MAX_UPLOAD_BYTES) throw new Error("This image is larger than 5 MB.");

  const form = new FormData();
  form.append("folder", folder);
  form.append("file", file);
  const { url } = await postFile<{ url: string }>("/api/admin/upload", form, onProgress);
  return url;
}

/** Sends a file and reports progress, which fetch cannot do. Rejects with a message to show. */
export function postFile<T>(
  address: string,
  form: FormData,
  onProgress?: (percent: number) => void
): Promise<T> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", address);
    xhr.responseType = "json";
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress?.(Math.round((e.loaded / e.total) * 100));
    };
    xhr.onload = () => {
      const body = xhr.response as (T & { error?: string }) | null;
      if (xhr.status >= 200 && xhr.status < 300 && body) resolve(body);
      else if (xhr.status === 401) reject(new Error("Your session has expired. Sign in again."));
      else reject(new Error(body?.error ?? "The image could not be uploaded."));
    };
    xhr.onerror = () => reject(new Error("Could not reach the server. Try again."));
    xhr.send(form);
  });
}
