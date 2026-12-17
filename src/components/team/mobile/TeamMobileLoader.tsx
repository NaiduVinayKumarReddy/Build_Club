"use client";

import React from "react";
import dynamic from "next/dynamic";
import { useIsMobileOrTablet } from "@/hooks/useMediaQuery";
import type { MeshTeamMember } from "../mesh/team-mesh-types";

const LazyTeamScene3DMobile = dynamic(
  () =>
    import("./TeamScene3DMobile").then((m) => m.TeamScene3DMobile),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[70svh] items-center justify-center bg-[#07090B] font-mono text-xs uppercase tracking-[0.16em] text-[#B6F23A]">
        Loading team...
      </div>
    ),
  }
);

/**
 * Hydration-safe mobile gate (<1024px only).
 * On desktop (>=1024px), mounts nothing and downloads zero mobile JS.
 */
export function TeamMobileLoader({ members }: { members: MeshTeamMember[] }) {
  const isBelowLg = useIsMobileOrTablet();

  if (!isBelowLg) return null;
  return <LazyTeamScene3DMobile members={members} />;
}
