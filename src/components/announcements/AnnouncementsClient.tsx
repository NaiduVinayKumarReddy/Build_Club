"use client";

import React, { useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { Announcement } from "@/lib/types/domain";

export function AnnouncementsClient({ items }: { items: Announcement[] }) {
  const [category, setCategory] = useState("all");

  const tabs = useMemo(
    () => [
      { id: "all", label: "All Notices" },
      ...Array.from(new Set(items.map((i) => i.category))).map((c) => ({
        id: c as string,
        label: c as string,
      })),
    ],
    [items]
  );
  const filtered = category === "all" ? items : items.filter((i) => i.category === category);

  if (items.length === 0) {
    return (
      <p className="font-body text-body-md text-on-surface-variant">
        No announcements have been published yet.
      </p>
    );
  }

  return (
    <>
      <div className="border-b border-soft-border">
        <UnderlineTabs
          tabs={tabs}
          active={category}
          onChange={setCategory}
          label="Announcement categories"
          panelId="panel-announcements"
        />
      </div>
      <div id="panel-announcements" role="tabpanel" aria-label="Announcements">
        {filtered.map((item, index) => (
          <details key={item.id} open={index === 0} className="group border-b border-soft-border">
            <summary className="flex list-none items-start justify-between gap-gutter-md py-gutter-lg [&::-webkit-details-marker]:hidden">
              <span className="flex flex-col gap-gutter-xs">
                <span className="flex flex-wrap items-center gap-gutter-sm">
                  <Badge variant="highlight">{item.category}</Badge>
                  {item.priority === "high" && <Badge variant="accent">High priority</Badge>}
                  <span className="font-mono text-mono-sm text-outline">
                    {item.published_label}
                  </span>
                </span>
                <h2 className="font-headline text-headline-md text-on-surface">{item.title}</h2>
                <span className="font-body text-body-md text-on-surface-variant">
                  {item.summary}
                </span>
              </span>
              <span className="shrink-0 font-label text-label-lg text-secondary">
                <span className="group-open:hidden">Read</span>
                <span className="hidden group-open:inline">Close</span>
              </span>
            </summary>
            <p className="max-w-prose whitespace-pre-line pb-gutter-lg font-body text-body-md text-on-surface">
              {item.body}
            </p>
          </details>
        ))}
      </div>
    </>
  );
}
