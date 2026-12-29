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
  neutral: "border border-soft-border bg-surface text-on-surface-variant",
  accent: "bg-workshop-amber text-on-workshop-amber",
  secondary: "border border-soft-border bg-surface-container-low text-secondary",
  highlight: "border border-soft-border bg-mist-mint text-on-mist-mint",
  success: "border border-soft-border bg-mist-mint text-on-mist-mint",
  warning: "bg-warning-container text-on-warning-container",
  error: "bg-error-container text-on-error-container",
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
        "inline-flex items-center gap-gutter-xs rounded-sm px-gutter-sm py-gutter-xs",
        mono ? "font-mono text-mono-sm uppercase tabular-nums" : "font-label text-label-lg",
        BADGE_CLASSES[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
