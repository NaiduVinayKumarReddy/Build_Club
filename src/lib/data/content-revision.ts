import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";

/**
 * Live content sync.
 *
 * Every CMS write increments one counter in MongoDB. Each server process runs at most one
 * watcher (only while visitors are connected) and fans changes out over Server-Sent Events,
 * so database load does not grow with the number of open tabs and updates also reach
 * visitors served by a different instance.
 */
const COLLECTION = "content_state";
const POLL_MS = 2_000;
export const MAX_LIVE_CONNECTIONS = 1_000;

type Listener = (revision: number) => void;

interface LiveState {
  listeners: Set<Listener>;
  timer: ReturnType<typeof setInterval> | null;
  last: number | null;
  reading: boolean;
}

const globalForLive = globalThis as unknown as { __bcLiveContent?: LiveState };
const live: LiveState = (globalForLive.__bcLiveContent ??= {
  listeners: new Set(),
  timer: null,
  last: null,
  reading: false,
});

export async function getContentRevision(): Promise<number | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db.collection(COLLECTION).findOne({ key: "public" });
    return typeof doc?.revision === "number" ? doc.revision : 0;
  } catch {
    return null;
  }
}

function publish(revision: number) {
  if (live.last !== null && revision <= live.last) return;
  live.last = revision;
  for (const listener of [...live.listeners]) listener(revision);
}

/** Returns false when the change was saved but visitors could not be notified. */
export async function bumpContentRevision(): Promise<boolean> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const db = await getMongoDb();
      const doc = await db
        .collection(COLLECTION)
        .findOneAndUpdate(
          { key: "public" },
          { $inc: { revision: 1 }, $set: { updated_at: new Date().toISOString() } },
          { upsert: true, returnDocument: "after" }
        );
      if (typeof doc?.revision === "number") publish(doc.revision);
      return true;
    } catch (err) {
      console.error("[live-content] Could not record content change:", err);
    }
  }
  return false;
}

async function poll() {
  if (live.reading) return;
  live.reading = true;
  try {
    const revision = await getContentRevision();
    if (revision !== null) publish(revision);
  } finally {
    live.reading = false;
  }
}

export function liveConnectionCount(): number {
  return live.listeners.size;
}

export function subscribeToContent(listener: Listener): () => void {
  live.listeners.add(listener);
  live.timer ??= setInterval(() => void poll(), POLL_MS);
  return () => {
    live.listeners.delete(listener);
    if (live.listeners.size === 0 && live.timer) {
      clearInterval(live.timer);
      live.timer = null;
      live.last = null;
    }
  };
}
