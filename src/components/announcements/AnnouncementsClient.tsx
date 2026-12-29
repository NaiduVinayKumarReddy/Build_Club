"use client";

import React, { useMemo, useState } from "react";
import { Bell, ChevronDown, ChevronUp } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { Announcement } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

export function AnnouncementsClient({ items }: { items: Announcement[] }) {
  const [category, setCategory] = useState("all");
  const [expandedId, setExpandedId] = useState<string | null>(items[0]?.id ?? null);

  const categories = useMemo(
    () => ["all", ...Array.from(new Set(items.map((i) => i.category)))],
    [items]
  );

  const filtered = useMemo(() => {
    if (category === "all") return items;
    return items.filter((i) => i.category === category);
  }, [items, category]);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-6">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer",
              category === cat
                ? "bg-accent text-on-accent"
                : "border border-border bg-surface text-titanium hover:text-soft-white"
            )}
          >
            {cat === "all" ? "ALL NOTICES" : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-surface p-12 text-center">
          <Bell className="h-8 w-8 text-text-muted" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-soft-white">
            {items.length === 0 ? "No notices posted yet." : "No notices in this category."}
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {filtered.map((item) => {
            const expanded = expandedId === item.id;
            const priorityBadge =
              item.priority === "high"
                ? { variant: "accent" as const, label: "HIGH PRIORITY" }
                : item.priority === "normal"
                ? { variant: "secondary" as const, label: "NOTICE" }
                : { variant: "neutral" as const, label: "UPDATE" };

            return (
              <article
                key={item.id}
                className="overflow-hidden rounded-lg border border-border bg-surface"
              >
                <button
                  type="button"
                  onClick={() => setExpandedId(expanded ? null : item.id)}
                  aria-expanded={expanded}
                  className="flex w-full items-start justify-between gap-4 p-6 text-left transition-colors hover:bg-surface-secondary cursor-pointer"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={priorityBadge.variant}>{priorityBadge.label}</Badge>
                      <Badge variant="neutral">{item.category}</Badge>
                      <span className="font-mono text-xs text-text-muted">
                        {item.published_label}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-soft-white">
                      {item.title}
                    </h2>
                    <p className="text-sm text-titanium">{item.summary}</p>
                  </div>
                  <span className="mt-1 shrink-0 rounded border border-border bg-surface-secondary p-2 text-soft-white">
                    {expanded ? (
                      <ChevronUp className="h-4 w-4" />
                    ) : (
                      <ChevronDown className="h-4 w-4" />
                    )}
                  </span>
                </button>

                {expanded && (
                  <div className="border-t border-border bg-surface-secondary px-6 py-5 text-sm leading-relaxed whitespace-pre-line text-soft-white">
                    {item.body}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
