"use client";

import React from "react";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import {
  getMemberMonogram,
  getTierDisplayLabel,
  type MeshTeamMember,
} from "./team-mesh-types";

interface TeamMobileBusViewProps {
  members: MeshTeamMember[];
  selectedMemberId: string | null;
  onSelectMember: (member: MeshTeamMember, triggerEl?: HTMLElement | null) => void;
}

export function TeamMobileBusView({
  members,
  selectedMemberId,
  onSelectMember,
}: TeamMobileBusViewProps) {
  return (
    <div className="mesh-bus-track">
      {/* Left animated copper bus trace with downward packets */}
      <div aria-hidden="true" className="mesh-bus-line">
        <span className="mesh-bus-packet" style={{ animationDelay: "0s" }} />
        <span className="mesh-bus-packet" style={{ animationDelay: "1.6s" }} />
      </div>

      <div className="flex flex-col gap-3">
        {members.map((member) => {
          const active = selectedMemberId === member.id;
          const monogram = getMemberMonogram(member);
          const isRouter =
            member.tier === "faculty" ||
            member.tier === "lead" ||
            member.tier === "domain-lead";

          return (
            <button
              key={member.id}
              type="button"
              onClick={(e) => onSelectMember(member, e.currentTarget)}
              className={`mesh-card group relative flex w-full items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                active
                  ? "border-accent bg-surface-elevated"
                  : "border-border bg-surface hover:border-accent/60"
              }`}
            >
              {/* Solder node tap joining bus line on left */}
              <span
                aria-hidden="true"
                className={`absolute top-1/2 -left-[22px] h-3 w-3 -translate-y-1/2 rounded-full border-2 ${
                  isRouter
                    ? "border-accent bg-obsidian shadow-[0_0_8px_rgba(224,101,47,0.7)]"
                    : "border-border-strong bg-surface"
                }`}
              />
              <span
                aria-hidden="true"
                className="absolute top-1/2 -left-[10px] h-[1.5px] w-2.5 -translate-y-1/2 bg-accent/55"
              />

              <div className="flex min-w-0 items-center gap-3">
                {member.photo ? (
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded border border-accent/60">
                    <Image
                      src={member.photo}
                      alt={member.name}
                      fill
                      sizes="44px"
                      className="mesh-photo-duotone object-cover"
                    />
                    <span aria-hidden="true" className="mesh-photo-duotone-tint pointer-events-none absolute inset-0" />
                  </div>
                ) : (
                  <span className="mesh-chip-frame h-11 w-11 shrink-0 rounded font-mono text-xs font-bold text-soft-white">
                    {monogram}
                  </span>
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-display text-sm font-bold text-soft-white">
                      {member.name}
                    </span>
                    <span className="mesh-led shrink-0" aria-hidden="true" />
                  </div>
                  <p className="truncate text-xs text-accent-secondary">{member.role}</p>
                  <p className="mt-0.5 truncate font-mono text-[10px] text-text-muted">
                    {member.team} · {getTierDisplayLabel(member.tier)}
                  </p>
                </div>
              </div>

              <ArrowUpRight className="h-4 w-4 shrink-0 text-titanium" aria-hidden="true" />
            </button>
          );
        })}
      </div>
    </div>
  );
}
