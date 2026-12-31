"use client";

import React, { useState } from "react";
import { SafeImage } from "@/components/ui/SafeImage";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { TeamMember } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

type Group = TeamMember["group_type"];

const GROUPS: Array<{
  id: Group;
  title: string;
  grid: string;
}> = [
  {
    id: "faculty",
    title: "Faculty Mentors",
    grid: "gap-gutter-xl md:grid-cols-3",
  },
  {
    id: "leadership",
    title: "Student Leads",
    grid: "gap-gutter-xl md:grid-cols-2",
  },
  {
    id: "executive",
    title: "Core Team",
    grid: "gap-gutter-xl sm:grid-cols-2 lg:grid-cols-4",
  },
  {
    id: "working_group",
    title: "Workshop Coordinators",
    grid: "gap-gutter-xl md:grid-cols-2",
  },
];

const TABS: Array<{ id: "all" | Group; label: string }> = [
  { id: "all", label: "All Members" },
  ...GROUPS.map((g) => ({ id: g.id, label: g.title })),
];

const tagClass = "rounded-sm px-gutter-sm py-gutter-xs font-mono text-mono-sm";

function initials(name: string) {
  const words = name
    .replace(/\b(dr|prof|mr|mrs|ms)\b\.?/gi, "")
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length > 1);
  if (words.length > 1) return (words[0][0] + words[1][0]).toUpperCase();
  return (words[0] ?? name).slice(0, 2).toUpperCase();
}

const join = (...parts: string[]) =>
  parts
    .map((p) => p?.trim())
    .filter(Boolean)
    .join(" · ");

/** The role is already implied by the section heading for plain members. */
const distinctRole = (role: string) =>
  /^(core (team|member|team member)|workshop coordinator|coordinator|member)$/i.test(role.trim())
    ? ""
    : role;

function Avatar({ member, className }: { member: TeamMember; className: string }) {
  const monogram = (
    <div
      aria-hidden="true"
      className={cn("flex shrink-0 items-center justify-center font-headline", className)}
    >
      {initials(member.name)}
    </div>
  );
  if (!member.avatar_url) return monogram;
  return (
    <SafeImage
      src={member.avatar_url}
      alt=""
      width={224}
      height={224}
      unoptimized={!member.avatar_url.startsWith("/images/")}
      className={cn("shrink-0 object-cover", className)}
      fallback={monogram}
    />
  );
}

function MemberLinks({ member, skills = true }: { member: TeamMember; skills?: boolean }) {
  const links = [
    ["GitHub", member.github_url],
    ["LinkedIn", member.linkedin_url],
    ["Instagram", member.instagram_url],
    ["Website", member.website_url],
  ].filter((l): l is [string, string] => Boolean(l[1]));
  const list = skills ? (member.skills ?? []) : [];
  if (links.length === 0 && list.length === 0) return null;
  return (
    <div className="flex flex-wrap items-center gap-gutter-xs border-t border-soft-border pt-gutter-sm">
      {list.map((skill) => (
        <span
          key={skill}
          className={cn(tagClass, "border border-soft-border bg-surface text-on-surface-variant")}
        >
          {skill}
        </span>
      ))}
      {links.map(([label, href]) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="px-gutter-xs py-gutter-xs font-label text-label-lg text-secondary transition-colors duration-state-change hover:text-primary"
        >
          {label}
          <span className="sr-only"> profile of {member.name}</span>
        </a>
      ))}
    </div>
  );
}

function MemberCard({ member, first }: { member: TeamMember; first: boolean }) {
  if (member.group_type === "faculty") {
    return (
      <article className="flex flex-col gap-gutter-md border-t-4 border-primary pt-gutter-lg">
        <div className="flex items-start justify-between gap-gutter-md">
          <Avatar
            member={member}
            className="h-28 w-28 bg-muted-teal text-headline-lg text-on-muted-teal"
          />
          <span
            className={cn(
              tagClass,
              "uppercase",
              first
                ? "bg-signal text-on-signal"
                : "border border-soft-border bg-mist-mint text-on-mist-mint",
            )}
          >
            {member.role}
          </span>
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h3 className="font-headline text-headline-sm text-on-surface">{member.name}</h3>
          <p className="font-mono text-mono-sm text-secondary">
            {join(member.branch, member.working_group)}
          </p>
        </div>
        <p className="text-pretty font-body text-body-sm text-on-surface-variant">{member.bio}</p>
        <MemberLinks member={member} />
      </article>
    );
  }

  if (member.group_type === "leadership") {
    return (
      <article className="flex flex-col gap-gutter-md border-t-4 border-primary pt-gutter-lg sm:flex-row sm:items-start">
        <Avatar
          member={member}
          className="h-32 w-28 bg-mist-mint text-headline-lg text-on-mist-mint"
        />
        <div className="flex flex-1 flex-col gap-gutter-xs">
          <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
            <h3 className="font-headline text-headline-sm text-on-surface">{member.name}</h3>
            <span
              className={cn(
                tagClass,
                "border border-soft-border bg-surface-container-low uppercase text-secondary",
              )}
            >
              {member.role}
            </span>
          </div>
          <p className="font-mono text-mono-sm text-outline">
            {join(member.branch, member.year_label)}
          </p>
          <p className="font-body text-body-sm text-on-surface-variant">{member.bio}</p>
          <MemberLinks member={member} />
        </div>
      </article>
    );
  }

  const branchYear = `${member.branch} ${member.year_label}`.trim();

  if (member.group_type === "executive") {
    return (
      <article className="flex flex-col gap-gutter-sm border-t border-border-strong pt-gutter-md">
        <div className="flex items-center gap-gutter-sm">
          <Avatar
            member={member}
            className="h-16 w-16 bg-mist-mint text-headline-sm text-on-mist-mint"
          />
          <div>
            <h3 className="font-headline text-title-md text-on-surface">{member.name}</h3>
            <span className="font-mono text-mono-sm text-outline">
              {join(branchYear, distinctRole(member.role))}
            </span>
          </div>
        </div>
        <p className="font-body text-body-sm text-on-surface-variant">{member.bio}</p>
        <MemberLinks member={member} />
      </article>
    );
  }

  return (
    <article className="flex items-start gap-gutter-md border-t border-border-strong pt-gutter-md">
      <Avatar
        member={member}
        className="h-16 w-16 bg-surface-container-low text-headline-sm text-on-surface"
      />
      <div className="flex flex-col gap-gutter-xs">
        <h3 className="font-headline text-title-md text-on-surface">{member.name}</h3>
        <span className="font-mono text-mono-sm text-outline">
          {join(branchYear, distinctRole(member.role), member.working_group)}
        </span>
        <p className="font-body text-body-sm text-on-surface-variant">{member.bio}</p>
        <MemberLinks member={member} />
      </div>
    </article>
  );
}

export function TeamDirectory({ members }: { members: TeamMember[] }) {
  const [group, setGroup] = useState<"all" | Group>("all");
  const visible = GROUPS.map((g) => ({
    ...g,
    members: members.filter((m) => m.group_type === g.id),
  })).filter((g) => (group === "all" ? g.members.length > 0 : g.id === group));

  return (
    <>
      <div className="mb-gutter-xl border-b border-soft-border">
        <UnderlineTabs
          tabs={TABS}
          active={group}
          onChange={setGroup}
          label="Team groups"
          panelId="panel-team"
        />
      </div>

      <div
        id="panel-team"
        role="tabpanel"
        aria-labelledby={`panel-team-tab-${group}`}
        className="flex flex-col gap-section-md"
      >
        {visible.map((g) => (
          <section key={g.id} aria-label={g.title} className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-baseline justify-between gap-gutter-sm pb-gutter-sm">
              <h2 className="poster font-display text-display-md-mobile text-on-surface md:text-display-md">
                {g.title}
              </h2>
              {g.members.length > 1 && (
                <span className="font-body text-body-md text-on-surface-variant">
                  {g.members.length} people
                </span>
              )}
            </div>
            {g.members.length === 0 ? (
              <p className="font-body text-body-md text-on-surface-variant">
                Profiles for this group will appear here soon.
              </p>
            ) : (
              <div className={cn("grid grid-cols-1", g.grid)}>
                {g.members.map((member, index) => (
                  <MemberCard key={member.id} member={member} first={index === 0} />
                ))}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
