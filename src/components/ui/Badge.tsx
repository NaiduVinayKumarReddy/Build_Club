import React from "react";
import { cn } from "@/lib/utilities/cn";

type BadgeVariant =
  | "neutral"
  | "accent"
  | "secondary"
  | "highlight"
  | "success"
  | "warning"
  | "error";

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-surface-secondary text-titanium border border-border",
  accent: "bg-accent text-on-accent border border-transparent",
  secondary: "bg-surface-elevated text-accent-secondary border border-border",
  highlight: "bg-highlight text-on-highlight border border-transparent",
  success: "bg-highlight text-on-highlight border border-transparent",
  warning: "bg-status-warning text-on-warning border border-transparent",
  error: "bg-status-error text-on-error border border-transparent",
};

export function Badge({
  variant = "neutral",
  mono = true,
  className,
  children,
}: {
  variant?: BadgeVariant;
  mono?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-2.5 py-1 text-[11px] font-semibold leading-none",
        mono && "font-mono uppercase tracking-wider tabular-nums",
        BADGE_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
