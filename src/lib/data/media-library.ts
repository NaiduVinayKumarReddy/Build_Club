import { getCmsMediaCollection, getMongoDb } from "@/lib/db/mongodb";

export interface MediaItem {
  id: string;
  url: string;
  fileName: string;
  folder: string;
  sizeBytes: number;
  createdAt: string;
  /** Titles of the content that shows this image. */
  usedIn: string[];
}

const CONTENT = [
  ["events", "title"],
  ["projects", "title"],
  ["team_members", "name"],
  ["gallery_items", "title"],
  ["journal_posts", "title"],
  ["announcements", "title"],
  ["cms_components", "name"],
  ["club_settings", "club_name"],
] as const;

/** Every image reference in the CMS content, including nested ones such as event photos. */
async function findUsage(): Promise<Map<string, string[]>> {
  const db = await getMongoDb();
  const usage = new Map<string, string[]>();
  const collections = await Promise.all(
    CONTENT.map(async ([name, label]) => ({
      label,
      docs: await db.collection(name).find({}).toArray(),
    }))
  );
  for (const { label, docs } of collections) {
    for (const doc of docs) {
      const ids = new Set(
        [...JSON.stringify(doc).matchAll(/\/api\/media\/([\w-]+)/g)].map((match) => match[1])
      );
      for (const id of ids) usage.set(id, [...(usage.get(id) ?? []), String(doc[label] ?? "")]);
    }
  }
  return usage;
}

export async function listMedia(): Promise<MediaItem[]> {
  const media = await getCmsMediaCollection();
  const [docs, usage] = await Promise.all([
    media.find({}, { projection: { data: 0 } }).sort({ createdAt: -1 }).limit(500).toArray(),
    findUsage(),
  ]);
  return docs.map((doc) => ({
    id: doc.id,
    url: `/api/media/${doc.id}`,
    fileName: doc.fileName,
    folder: doc.folder,
    sizeBytes: doc.sizeBytes,
    createdAt: doc.createdAt,
    usedIn: usage.get(doc.id) ?? [],
  }));
}

/** Refuses while any content still shows the image, so a page can never lose its photo. */
export async function deleteUnusedMedia(
  id: string
): Promise<{ ok: true } | { ok: false; status: 404 | 409; error: string }> {
  const usedIn = (await findUsage()).get(id);
  if (usedIn) {
    return { ok: false, status: 409, error: `This image is used in ${usedIn.join(", ")}.` };
  }
  const { deletedCount } = await (await getCmsMediaCollection()).deleteOne({ id });
  return deletedCount ? { ok: true } : { ok: false, status: 404, error: "Image not found." };
}
