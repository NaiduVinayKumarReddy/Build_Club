"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";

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

/**
 * Code-split + idle-deferred loader for WebGL ambient sparks and desktop smooth scroll.
 * Skips duplicate WebGL on Home (Hero has its own canvas) and heavy shaders on touch devices.
 */
export function DeferredCinematicSystems() {
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [enableSubpageWebGL, setEnableSubpageWebGL] = useState(false);

  useEffect(() => {
    let timer = 0;
    const w = window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };

    const activate = () => {
      const isTouch =
        window.matchMedia("(pointer: coarse)").matches ||
        window.innerWidth < 1024;
      setEnableSubpageWebGL(!isTouch);
      setReady(true);
    };

    if (typeof w.requestIdleCallback === "function") {
      const idleId = w.requestIdleCallback(activate, { timeout: 550 });
      return () => w.cancelIdleCallback?.(idleId);
    }

    timer = window.setTimeout(activate, 180);
    return () => window.clearTimeout(timer);
  }, []);

  if (!ready) return null;

  return (
    <>
      <LenisScroll />
      {enableSubpageWebGL && pathname !== "/" && <AmbientAtelierCanvas />}
    </>
  );
}
