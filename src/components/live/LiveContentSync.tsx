"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

const CONNECT_DELAY_MS = 1_500;
const MAX_JITTER_MS = 600;
const MAX_RETRY_MS = 60_000;

/**
 * Refreshes server-rendered content when the CMS publishes a change. `router.refresh()` keeps
 * scroll position and anything typed into a form. Hidden tabs disconnect, then catch up.
 */
export function LiveContentSync({ revision }: { revision: number | null }) {
  const router = useRouter();
  const isAdmin = usePathname().startsWith("/admin");
  const enabled = revision !== null && !isAdmin;
  const seen = useRef(revision ?? 0);

  useEffect(() => {
    if (!enabled) return;

    let source: EventSource | null = null;
    let connectTimer: number | undefined;
    let refreshTimer: number | undefined;
    let failures = 0;
    let stopped = false;

    const disconnect = () => {
      window.clearTimeout(connectTimer);
      source?.close();
      source = null;
    };

    const connect = (delay: number) => {
      disconnect();
      connectTimer = window.setTimeout(() => {
        source = new EventSource("/api/live");
        source.onmessage = (event) => {
          failures = 0;
          const next = Number(event.data);
          if (!Number.isFinite(next) || next <= seen.current) return;
          // Spread refreshes out so one publish does not hit the database all at once
          window.clearTimeout(refreshTimer);
          refreshTimer = window.setTimeout(() => void refresh(next), Math.random() * MAX_JITTER_MS);
        };
        source.onerror = () => {
          // The browser retries dropped connections itself, but gives up on HTTP errors
          if (source?.readyState !== EventSource.CLOSED) return;
          retry();
        };
      }, delay);
    };

    const retry = () => {
      failures += 1;
      connect(Math.min(MAX_RETRY_MS, 1_500 * 2 ** failures));
    };

    // When a refresh request fails, Next.js falls back to a full page load, which would discard
    // anything the visitor typed. Confirm the server is reachable first, otherwise try later.
    const refresh = async (next: number) => {
      const reachable = await fetch("/icon.svg", { method: "HEAD", cache: "no-store" }).then(
        (res) => res.ok,
        () => false
      );
      if (stopped) return;
      if (!reachable) return retry();
      seen.current = Math.max(seen.current, next);
      router.refresh();
    };

    const onVisibility = () => {
      if (document.hidden) disconnect();
      else connect(0);
    };

    if (!document.hidden) connect(CONNECT_DELAY_MS);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stopped = true;
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearTimeout(refreshTimer);
      disconnect();
    };
  }, [enabled, router]);

  return null;
}
