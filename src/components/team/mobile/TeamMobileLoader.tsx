"use client";

import React, { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";
import type { MeshTeamMember } from "../mesh/team-mesh-types";

const LazyTeamCircuitSpineMobile = dynamic(
  () =>
    import("./TeamCircuitSpineMobile").then((m) => m.TeamCircuitSpineMobile),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[70svh] items-center justify-center bg-[#07090B] font-mono text-xs uppercase tracking-[0.2em] text-[#B6F23A]">
        INITIALIZING CIRCUIT SPINE...
      </div>
    ),
  }
);

function subscribeBelowLg(cb: () => void) {
  const mq = window.matchMedia("(max-width: 1023px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getBelowLgSnapshot(): boolean {
  return window.matchMedia("(max-width: 1023px)").matches;
}

/**
 * Hydration-safe mobile gate (<1024px only).
 * On desktop (>=1024px), mounts nothing and downloads zero mobile JS.
 */
export function TeamMobileLoader({ members }: { members: MeshTeamMember[] }) {
  const isBelowLg = useSyncExternalStore(
    subscribeBelowLg,
    getBelowLgSnapshot,
    () => false
  );

  if (!isBelowLg) return null;
  return <LazyTeamCircuitSpineMobile members={members} />;
}
