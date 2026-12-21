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
        "group relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-surface text-text-primary transition-all duration-200 hover:border-accent hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary cursor-pointer",
        className
      )}
    >
      <Sun
        aria-hidden="true"
        className={cn(
          "h-4 w-4 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          isDark
            ? "rotate-90 scale-0 opacity-0"
            : "rotate-0 scale-100 opacity-100 text-accent"
        )}
      />
      <Moon
        aria-hidden="true"
        className={cn(
          "absolute h-4 w-4 transition-all duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
          isDark
            ? "rotate-0 scale-100 opacity-100 text-copper-hot"
            : "-rotate-90 scale-0 opacity-0"
        )}
      />
    </button>
  );
}
