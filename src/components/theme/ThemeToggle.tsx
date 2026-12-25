"use client";

import React, { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "./ThemeProvider";
import { cn } from "@/lib/utilities/cn";

const subscribe = () => () => {};

/**
 * Compact, accessible, animated icon-only Sun/Moon theme toggle.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const mounted = useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );

  const isDark = mounted ? resolvedTheme === "dark" : false;

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      aria-pressed={isDark}
      title={isDark ? "Daylight studio theme" : "Dark forge theme"}
      className={cn(
        "group relative inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-text-primary hover:border-accent hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary cursor-pointer",
        className
      )}
    >
      {isDark ? (
        <Moon aria-hidden="true" className="h-4 w-4 text-[#FF8A4C]" />
      ) : (
        <Sun aria-hidden="true" className="h-4 w-4 text-[#E0652F]" />
      )}
    </button>
  );
}
