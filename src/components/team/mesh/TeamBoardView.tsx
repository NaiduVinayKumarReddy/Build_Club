"use client";

import React from "react";
import Image from "next/image";
import { useTheme } from "@/components/theme/ThemeProvider";
import {
  getMemberMonogram,
  isPlaceholderMember,
  TEAM_DOMAINS,
  type MeshTeamMember,
} from "./team-mesh-types";

interface TeamBoardViewProps {
  members: MeshTeamMember[];
  selectedMemberId: string | null;
  onSelectMember: (member: MeshTeamMember, triggerEl?: HTMLElement | null) => void;
}

function MemberDieAvatar({ member, size = "md" }: { member: MeshTeamMember; size?: "lg" | "md" }) {
  const monogram = getMemberMonogram(member);
  const dim = size === "lg" ? "h-14 w-14 text-sm" : "h-11 w-11 text-xs";

  if (member.photo) {
    return (
      <div className={`relative shrink-0 overflow-hidden rounded border border-accent/60 bg-surface-secondary ${dim}`}>
        <Image
          src={member.photo}
          alt={member.name}
          fill
          sizes="56px"
          className="mesh-photo-duotone object-cover"
        />
        <span aria-hidden="true" className="mesh-photo-duotone-tint pointer-events-none absolute inset-0" />
      </div>
    );
  }

  return (
    <div className={`mesh-chip-frame shrink-0 rounded font-mono font-bold tracking-wider text-soft-white ${dim}`}>
      {monogram}
    </div>
  );
}

export function TeamBoardView({
  members,
  selectedMemberId,
  onSelectMember,
}: TeamBoardViewProps) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  return (
    <div className="mesh-pcb-board relative overflow-hidden rounded-xl border border-border p-4 sm:p-6">
      {/* Subtle copper trace atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-30"
        style={{
          backgroundImage: `url("${isDark ? "/images/dark/team/copper-trace-overlay.webp" : "/images/light/team/copper-trace-overlay.webp"}")`,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      />

      <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
        {TEAM_DOMAINS.map((domain, dIdx) => {
          const group = members.filter((m) => m.team === domain);
          if (group.length === 0) return null;

          const routers = group.filter(
            (m) => m.tier === "faculty" || m.tier === "lead" || m.tier === "domain-lead"
          );
          const endNodes = group.filter(
            (m) => m.tier === "builder" || m.tier === "ops"
          );

          return (
            <section
              key={domain}
              aria-label={`${domain} PCB module`}
              className="mesh-pcb-module rounded-xl p-5 sm:p-6"
            >
              {/* PCB Corner Mounting Holes */}
              <span aria-hidden="true" className="absolute top-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-accent/50 bg-surface-secondary" />
              <span aria-hidden="true" className="absolute top-2.5 right-2.5 h-2.5 w-2.5 rounded-full border border-accent/50 bg-surface-secondary" />
              <span aria-hidden="true" className="absolute bottom-2.5 left-2.5 h-2.5 w-2.5 rounded-full border border-accent/50 bg-surface-secondary" />
              <span aria-hidden="true" className="absolute right-2.5 bottom-2.5 h-2.5 w-2.5 rounded-full border border-accent/50 bg-surface-secondary" />

              {/* Silkscreen Module Header */}
              <div className="mb-4 flex items-center justify-between border-b border-border/80 pb-3 pl-3 pr-3">
                <div>
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-accent-secondary">
                    MOD-0{dIdx + 1}
                  </span>
                  <h3 className="font-display text-xl font-bold text-soft-white">
                    {domain}
                  </h3>
                </div>
                <span className="font-mono text-xs text-titanium tabular-nums">
                  {group.length} {group.length === 1 ? "member" : "members"}
                </span>
              </div>

              {/* Router / Lead Chips */}
              {routers.length > 0 && (
                <div className="relative mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {routers.map((m) => {
                    const active = selectedMemberId === m.id;
                    const placeholder = isPlaceholderMember(m);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        data-cursor="ping"
                        data-cursor-label={placeholder ? m.role : m.name}
                        onClick={(e) => onSelectMember(m, e.currentTarget)}
                        className={`mesh-pcb-chip group flex items-center gap-3.5 rounded-lg p-3.5 text-left cursor-pointer ${
                          active ? "border-accent shadow-[0_0_24px_-6px_rgba(224,101,47,0.5)]" : ""
                        }`}
                      >
                        <span aria-hidden="true" className="mesh-pcb-chip-pins pointer-events-none absolute inset-0" />
                        <MemberDieAvatar member={m} size="lg" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-display text-sm font-bold text-soft-white">
                              {m.name}
                            </span>
                            <span className="mesh-led shrink-0" aria-hidden="true" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-accent-secondary">
                            {m.role}
                          </p>
                          <p className="mt-1 font-mono text-[10px] text-text-muted">
                            {[m.branch, m.year].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Copper Bus Trace connecting Router tier to Module Builder Chips */}
              {routers.length > 0 && endNodes.length > 0 && (
                <div aria-hidden="true" className="relative mx-auto mb-4 h-4 w-full">
                  <svg viewBox="0 0 400 16" preserveAspectRatio="none" className="h-full w-full">
                    <path
                      d="M 200 0 V 8 M 40 8 H 360 M 40 8 V 16 M 146 8 V 16 M 254 8 V 16 M 360 8 V 16"
                      fill="none"
                      stroke="rgba(224, 101, 47, 0.45)"
                      strokeWidth="1.5"
                    />
                  </svg>
                </div>
              )}

              {/* End Node Chips Grid */}
              {endNodes.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {endNodes.map((m) => {
                    const active = selectedMemberId === m.id;
                    const placeholder = isPlaceholderMember(m);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        data-cursor="ping"
                        data-cursor-label={placeholder ? m.role : m.name}
                        onClick={(e) => onSelectMember(m, e.currentTarget)}
                        className={`mesh-pcb-chip group flex items-center gap-3 rounded-lg p-3 text-left cursor-pointer ${
                          active ? "border-accent shadow-[0_0_20px_-6px_rgba(224,101,47,0.5)]" : ""
                        }`}
                      >
                        <span aria-hidden="true" className="mesh-pcb-chip-pins pointer-events-none absolute inset-0" />
                        <MemberDieAvatar member={m} size="md" />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="truncate font-display text-sm font-semibold text-soft-white">
                              {m.name}
                            </span>
                            <span className="mesh-led shrink-0" aria-hidden="true" />
                          </div>
                          <p className="mt-0.5 truncate text-xs text-titanium">{m.role}</p>
                          <p className="mt-0.5 font-mono text-[10px] text-text-muted">
                            {[m.branch, m.year].filter(Boolean).join(" · ")}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
