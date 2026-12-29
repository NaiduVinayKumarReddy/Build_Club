"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ArrowUpRight } from "lucide-react";
import {
  getMemberMonogram,
  isPlaceholderMember,
  TIER_ORDER,
  type MeshTeamMember,
} from "./team-mesh-types";

type SortKey = "tier" | "name" | "role" | "team" | "branch" | "year";

interface TeamListViewProps {
  members: MeshTeamMember[];
  selectedMemberId: string | null;
  onSelectMember: (member: MeshTeamMember, triggerEl?: HTMLElement | null) => void;
}

export function TeamListView({
  members,
  selectedMemberId,
  onSelectMember,
}: TeamListViewProps) {
  const [sortKey, setSortKey] = useState<SortKey>("tier");
  const [asc, setAsc] = useState(true);

  const sorted = useMemo(() => {
    const copy = [...members];
    copy.sort((a, b) => {
      let cmp = 0;
      if (sortKey === "tier") {
        cmp = TIER_ORDER[a.tier] - TIER_ORDER[b.tier];
      } else {
        cmp = a[sortKey].localeCompare(b[sortKey]);
      }
      return asc ? cmp : -cmp;
    });
    return copy;
  }, [members, sortKey, asc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setAsc(true);
    }
  };

  const renderSortIcon = (key: SortKey) => {
    if (sortKey !== key) return null;
    return asc ? (
      <ArrowUp className="h-3 w-3 text-accent-text" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3 w-3 text-accent-text" aria-hidden="true" />
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[680px] border-collapse text-left">
          <thead>
            <tr className="border-b border-border bg-surface-secondary font-mono text-[11px] uppercase tracking-wider text-text-muted">
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort("name")}
                  className="inline-flex items-center gap-1 hover:text-soft-white cursor-pointer"
                >
                  <span>Member</span>
                  {renderSortIcon("name")}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort("role")}
                  className="inline-flex items-center gap-1 hover:text-soft-white cursor-pointer"
                >
                  <span>Role</span>
                  {renderSortIcon("role")}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort("team")}
                  className="inline-flex items-center gap-1 hover:text-soft-white cursor-pointer"
                >
                  <span>Team</span>
                  {renderSortIcon("team")}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort("branch")}
                  className="inline-flex items-center gap-1 hover:text-soft-white cursor-pointer"
                >
                  <span>Branch</span>
                  {renderSortIcon("branch")}
                </button>
              </th>
              <th className="px-4 py-3">
                <button
                  type="button"
                  onClick={() => toggleSort("year")}
                  className="inline-flex items-center gap-1 hover:text-soft-white cursor-pointer"
                >
                  <span>Year</span>
                  {renderSortIcon("year")}
                </button>
              </th>
              <th className="px-4 py-3 text-right">Datasheet</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-border/70">
            {sorted.map((member) => {
              const active = selectedMemberId === member.id;
              const placeholder = isPlaceholderMember(member);
              const monogram = getMemberMonogram(member);

              return (
                <tr
                  key={member.id}
                  data-cursor="ping"
                  data-cursor-label={placeholder ? member.role : member.name}
                  onClick={(e) => onSelectMember(member, e.currentTarget)}
                  className={`mesh-list-row group transition-colors hover:bg-surface-secondary/90 cursor-pointer ${
                    active ? "bg-surface-secondary" : ""
                  }`}
                >
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      {member.photo ? (
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded border border-accent/60">
                          <Image
                            src={member.photo}
                            alt={member.name}
                            fill
                            sizes="36px"
                            className="mesh-photo-duotone object-cover"
                          />
                          <span aria-hidden="true" className="mesh-photo-duotone-tint pointer-events-none absolute inset-0" />
                        </div>
                      ) : (
                        <span className="mesh-chip-frame h-9 w-9 shrink-0 rounded font-mono text-[11px] font-bold text-soft-white">
                          {monogram}
                        </span>
                      )}
                      <span className="font-display text-sm font-bold text-soft-white">
                        {member.name}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-accent-secondary">{member.role}</td>
                  <td className="px-4 py-3 font-mono text-xs text-titanium">{member.team}</td>
                  <td className="px-4 py-3 font-mono text-xs text-titanium">{member.branch}</td>
                  <td className="px-4 py-3 font-mono text-xs text-text-muted">{member.year}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMember(member, e.currentTarget);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-border bg-obsidian px-2.5 py-1 font-mono text-[11px] text-titanium transition-colors hover:border-accent hover:text-soft-white cursor-pointer"
                    >
                      <span>Open</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
