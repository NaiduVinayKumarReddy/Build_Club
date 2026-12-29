import { NextRequest, NextResponse } from "next/server";
import {
  getContentRevision,
  liveConnectionCount,
  MAX_LIVE_CONNECTIONS,
  subscribeToContent,
} from "@/lib/data/content-revision";

export const dynamic = "force-dynamic";

const HEARTBEAT_MS = 25_000; // Azure closes connections that stay idle for ~230s

export async function GET(req: NextRequest) {
  const current = await getContentRevision();
  if (current === null || liveConnectionCount() >= MAX_LIVE_CONNECTIONS) {
    return NextResponse.json({ error: "Live updates unavailable." }, { status: 503 });
  }

  const encoder = new TextEncoder();
  let cleanup = () => {};

  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      const send = (chunk: string) => {
        if (closed) return;
        try {
          controller.enqueue(encoder.encode(chunk));
        } catch {
          cleanup();
        }
      };
      const unsubscribe = subscribeToContent((revision) => send(`data: ${revision}\n\n`));
      const heartbeat = setInterval(() => send(": keep-alive\n\n"), HEARTBEAT_MS);

      cleanup = () => {
        if (closed) return;
        closed = true;
        clearInterval(heartbeat);
        unsubscribe();
        req.signal.removeEventListener("abort", cleanup);
        try {
          controller.close();
        } catch {
          // already closed by the client
        }
      };

      req.signal.addEventListener("abort", cleanup);
      if (req.signal.aborted) return cleanup();
      send(`retry: 3000\ndata: ${current}\n\n`);
    },
    cancel() {
      cleanup();
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store, no-transform",
      "X-Accel-Buffering": "no",
    },
  });
}
