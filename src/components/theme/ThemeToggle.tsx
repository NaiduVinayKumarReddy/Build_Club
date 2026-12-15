"use client";

import React, { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme, type ThemePreference } from "./ThemeProvider";
import { cn } from "@/lib/utilities/cn";

const OPTIONS: Array<{ value: ThemePreference; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

const subscribe = () => () => {};

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { preference, setPreference } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  if (!mounted) {
    return (
      <div
        className="inline-flex h-9 items-center rounded-full border border-border bg-surface p-0.5"
        aria-hidden="true"
      >
        <span className="h-7 w-7 rounded-full" />
        <span className="h-7 w-7 rounded-full" />
        <span className="h-7 w-7 rounded-full" />
      </div>
    );
  }

  return (
    <div
      role="group"
      aria-label="Color theme"
      className="inline-flex items-center rounded-full border border-border bg-surface p-0.5"
    >
      {OPTIONS.map((opt) => {
        const Icon = opt.icon;
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPreference(opt.value)}
            aria-label={`Use ${opt.label} theme`}
            aria-pressed={active}
            title={`${opt.label} theme`}
            className={cn(
              "inline-flex items-center justify-center gap-1.5 rounded-full transition-colors duration-150",
              compact ? "h-7 w-7" : "h-7 px-2.5 text-xs font-medium",
              active
                ? "bg-surface-secondary text-text-primary border border-border"
                : "text-text-muted hover:text-text-primary"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {!compact && <span className="hidden xl:inline">{opt.label}</span>}
          </button>
        );
      })}
    </div>
  );
}
