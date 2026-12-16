"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LenisScroll = dynamic(
  () => import("@/components/cinematic/LenisScroll").then((m) => m.LenisScroll),
  { ssr: false }
);
const AmbientAtelierCanvas = dynamic(
  () =>
    import("@/components/cinematic/AmbientAtelierCanvas").then(
      (m) => m.AmbientAtelierCanvas
    ),
  { ssr: false }
);
const RoboticsSensorCursor = dynamic(
  () =>
    import("@/components/cinematic/RoboticsSensorCursor").then(
      (m) => m.RoboticsSensorCursor
    ),
  { ssr: false }
);

/**
 * Code-split + idle-deferred loader for WebGL ambient sparks, smooth scroll, and robotics sensor cursor.
 * Keeps initial hydration main-thread blocking time near 0ms so LCP and FCP remain instant.
 */
export function DeferredCinematicSystems() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let timer = 0;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    if (typeof w.requestIdleCallback === "function") {
      const idleId = w.requestIdleCallback(() => setReady(true), { timeout: 650 });
      return () => w.cancelIdleCallback?.(idleId);
    }

    timer = window.setTimeout(() => setReady(true), 220);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;

  return (
    <>
      <LenisScroll />
      <AmbientAtelierCanvas />
      <RoboticsSensorCursor />
    </>
  );
}
