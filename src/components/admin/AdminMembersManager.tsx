"use client";

import React, { useState } from "react";
import {
  ExternalLink,
  FileText,
  Search,
  User,
  UserCheck,
  UserX,
  X,
} from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { ResourceName } from "@/lib/data/admin-mutations";
import type { MemberProfileRecord } from "@/lib/types/domain";
import { cn, formatDateShort } from "@/lib/utilities/cn";

export function AdminMembersManager({
  members,
  busy,
  onMutate,
}: {
  members: MemberProfileRecord[];
  busy: boolean;
  onMutate: (params: {
    resource: ResourceName;
    action: "create" | "update" | "delete";
    id?: string;
    payload?: Record<string, unknown>;
    successMessage: string;
  }) => Promise<boolean>;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<"all" | "with_resume" | "with_nickname" | "disabled">(
    "all"
  );
  const [inspectMember, setInspectMember] = useState<MemberProfileRecord | null>(null);

  const q = search.trim().toLowerCase();
  const filtered = members
    .filter((m) => {
      if (filter === "with_resume") return Boolean(m.resumeFileId);
      if (filter === "with_nickname") return Boolean(m.nickname);
      if (filter === "disabled") return !m.isActive;
      return true;
    })
    .filter(
      (m) =>
        !q ||
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        (m.nickname ?? "").toLowerCase().includes(q) ||
        (m.rollNumber ?? "").toLowerCase().includes(q)
    );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: "all", label: `All (${members.length})` },
              {
                id: "with_resume",
                label: `With Resume (${members.filter((m) => m.resumeFileId).length})`,
              },
              {
                id: "with_nickname",
                label: `With Alias (${members.filter((m) => m.nickname).length})`,
              },
              {
                id: "disabled",
                label: `Disabled (${members.filter((m) => !m.isActive).length})`,
              },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer",
                filter === tab.id
                  ? "bg-accent text-on-accent"
                  : "border border-border bg-surface-secondary text-text-secondary hover:text-text-primary"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, alias, roll, email..."
            className="w-full rounded-full border border-border bg-surface-secondary py-1.5 pr-3 pl-9 text-xs text-text-primary focus:border-accent-secondary focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-12 text-center">
          <p className="font-display text-lg font-bold text-text-primary">
            No matching member profiles found
          </p>
          <p className="mt-1 text-sm text-text-secondary">
            Members appear here automatically when @vishnu.edu.in students sign in via Google.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {filtered.map((m) => (
            <div
              key={m.id}
              className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-secondary">
                  {m.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.picture}
                      alt={m.nickname || m.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-5 w-5 text-text-muted" aria-hidden="true" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="truncate font-display text-base font-bold text-text-primary">
                      {m.nickname ? `${m.nickname} (${m.name})` : m.name}
                    </h2>
                    <Badge variant={m.isActive ? "success" : "error"} mono>
                      {m.isActive ? "active" : "disabled"}
                    </Badge>
                    {m.resumeFileId && (
                      <Badge variant="secondary" mono>
                        resume
                      </Badge>
                    )}
                  </div>
                  <p className="truncate font-mono text-[11px] text-text-muted">
                    {m.email}
                    {m.rollNumber ? ` · ${m.rollNumber}` : ""}
                    {m.branch ? ` · ${m.branch}` : ""}
                    {m.yearOfStudy ? ` · ${m.yearOfStudy}` : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {m.resumeFileId && (
                  <a
                    href={`/api/profile/files/${m.resumeFileId}?download=1`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-surface-secondary px-3 py-1.5 font-mono text-[11px] font-semibold text-text-primary hover:border-accent-secondary"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Resume</span>
                  </a>
                )}
                {m.linkedinUrl && (
                  <a
                    href={m.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-border bg-surface-secondary px-3 py-1.5 font-mono text-[11px] font-semibold text-text-primary hover:border-accent"
                  >
                    <span>LinkedIn</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => setInspectMember(m)}
                >
                  Details
                </Button>
                <Button
                  type="button"
                  variant={m.isActive ? "danger" : "secondary"}
                  size="sm"
                  disabled={busy}
                  onClick={() =>
                    void onMutate({
                      resource: "members",
                      action: "update",
                      id: m.id,
                      payload: { isActive: !m.isActive },
                      successMessage: `${m.email} is now ${!m.isActive ? "active" : "disabled"}.`,
                    })
                  }
                >
                  {m.isActive ? (
                    <>
                      <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Disable</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Enable</span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {inspectMember && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-4 backdrop-blur-sm"
        >
          <div className="flex w-full max-w-lg flex-col gap-4 rounded-2xl border border-border bg-surface p-6">
            <div className="flex items-start justify-between gap-4 border-b border-border pb-3">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full border border-border bg-surface-secondary">
                  {inspectMember.picture ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={inspectMember.picture}
                      alt={inspectMember.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-5 w-5 text-text-muted" />
                  )}
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold text-text-primary">
                    {inspectMember.nickname || inspectMember.name}
                  </h3>
                  <p className="font-mono text-xs text-text-muted">{inspectMember.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectMember(null)}
                aria-label="Close member dialog"
                className="rounded-lg border border-border bg-surface-secondary p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  Google Name
                </span>
                <p className="text-text-primary">{inspectMember.name}</p>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  Custom Alias / Nickname
                </span>
                <p className="text-text-primary">{inspectMember.nickname || "Not set"}</p>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  Roll Number
                </span>
                <p className="text-text-primary">{inspectMember.rollNumber || "Not set"}</p>
              </div>
              <div>
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  Branch &amp; Year
                </span>
                <p className="text-text-primary">
                  {[inspectMember.branch, inspectMember.yearOfStudy].filter(Boolean).join(" · ") ||
                    "Not set"}
                </p>
              </div>
              <div className="col-span-2">
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  LinkedIn Profile
                </span>
                {inspectMember.linkedinUrl ? (
                  <a
                    href={inspectMember.linkedinUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-accent-text underline break-all"
                  >
                    {inspectMember.linkedinUrl}
                  </a>
                ) : (
                  <p className="text-text-secondary">Not linked</p>
                )}
              </div>
              <div className="col-span-2">
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  Bio
                </span>
                <p className="text-text-primary whitespace-pre-wrap">
                  {inspectMember.bio || "No bio added"}
                </p>
              </div>
              <div className="col-span-2">
                <span className="block font-mono text-[10px] uppercase text-text-muted">
                  Resume
                </span>
                {inspectMember.resumeFileId ? (
                  <div className="mt-1 flex items-center justify-between rounded-lg border border-border bg-surface-secondary px-3 py-2">
                    <span className="truncate text-xs font-medium text-text-primary">
                      {inspectMember.resumeFileName}
                    </span>
                    <a
                      href={`/api/profile/files/${inspectMember.resumeFileId}?download=1`}
                      className="inline-flex items-center gap-1 font-mono text-xs font-bold text-accent-text underline"
                    >
                      Download Resume
                    </a>
                  </div>
                ) : (
                  <p className="text-text-secondary">No resume uploaded</p>
                )}
              </div>
              <div className="col-span-2 font-mono text-[11px] text-text-muted">
                Last signed in: {formatDateShort(inspectMember.lastLoginAt)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
