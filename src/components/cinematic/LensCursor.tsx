"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { useCinematic } from "./CinematicProvider";

const emptySubscribe = () => () => {};
function getFinePointerSnapshot() {
  return window.matchMedia("(pointer: fine)").matches;
}

export function LensCursor() {
  const { reduceEffects, cursorMode } = useCinematic();
  const isFinePointer = useSyncExternalStore(
    emptySubscribe,
    getFinePointerSnapshot,
    () => false
  );
  const [pos, setPos] = useState({ x: -100, y: -100 });
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (reduceEffects || !isFinePointer) return;

    const onMove = (e: MouseEvent) => {
      setPos({ x: e.clientX, y: e.clientY });
      setVisible(true);
    };
    const onLeave = () => setVisible(false);

    window.addEventListener("mousemove", onMove, { passive: true });
    document.addEventListener("mouseleave", onLeave);
    return () => {
      window.removeEventListener("mousemove", onMove);
      document.removeEventListener("mouseleave", onLeave);
    };
  }, [reduceEffects, isFinePointer]);

  if (reduceEffects || !isFinePointer || !visible) return null;

  const badgeText =
    cursorMode === "inspect"
      ? "INSPECT"
      : cursorMode === "drag"
      ? "DRAG"
      : cursorMode === "view"
      ? "VIEW"
      : null;

  const size = badgeText ? 54 : cursorMode === "link" ? 36 : 24;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 z-[60] hidden transition-[width,height] duration-150 md:block"
      style={{
        transform: `translate3d(${pos.x - size / 2}px, ${pos.y - size / 2}px, 0)`,
        width: size,
        height: size,
      }}
    >
      <div
        className="flex h-full w-full items-center justify-center rounded-full border transition-colors duration-150"
        style={{
          borderColor:
            badgeText || cursorMode === "link"
              ? "rgba(224, 101, 47, 0.85)"
              : "rgba(198, 242, 78, 0.45)",
          backgroundColor: badgeText ? "rgba(11, 15, 14, 0.72)" : "transparent",
        }}
      >
        {badgeText ? (
          <span className="font-mono text-[8px] font-bold tracking-widest text-accent-secondary">
            {badgeText}
          </span>
        ) : (
          <span className="h-1 w-1 rounded-full bg-accent" />
        )}
      </div>
    </div>
  );
}
