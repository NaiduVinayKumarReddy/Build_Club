"use client";

import React, { useRef } from "react";
import { cn } from "@/lib/utilities/cn";

export interface TabItem<T extends string> {
  id: T;
  label: string;
}

/** Ids cannot hold spaces, and tab names can. */
export function tabElementId(panelId: string, id: string) {
  return `${panelId}-tab-${encodeURIComponent(id)}`;
}

/** Underlined tab row with arrow-key navigation. Selected tab only is in the tab order. */
export function UnderlineTabs<T extends string>({
  tabs,
  active,
  onChange,
  label,
  panelId,
}: {
  tabs: ReadonlyArray<TabItem<T>>;
  active: T;
  onChange: (id: T) => void;
  label: string;
  panelId: string;
}) {
  const listRef = useRef<HTMLDivElement>(null);

  const onKeyDown = (e: React.KeyboardEvent) => {
    const index = tabs.findIndex((t) => t.id === active);
    const next =
      e.key === "ArrowRight"
        ? (index + 1) % tabs.length
        : e.key === "ArrowLeft"
          ? (index - 1 + tabs.length) % tabs.length
          : e.key === "Home"
            ? 0
            : e.key === "End"
              ? tabs.length - 1
              : -1;
    if (next < 0) return;
    e.preventDefault();
    onChange(tabs[next].id);
    listRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      ref={listRef}
      role="tablist"
      aria-label={label}
      onKeyDown={onKeyDown}
      className="flex flex-wrap items-center gap-gutter-lg"
    >
      {tabs.map((tab) => {
        const selected = tab.id === active;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={tabElementId(panelId, tab.id)}
            aria-selected={selected}
            aria-controls={panelId}
            tabIndex={selected ? 0 : -1}
            onClick={() => onChange(tab.id)}
            className={cn(
              "border-b-2 pb-gutter-sm font-label text-label-lg transition-colors duration-state-change ease-state-change",
              selected
                ? "border-primary text-primary"
                : "border-transparent text-outline hover:text-on-surface"
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
