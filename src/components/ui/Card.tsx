import React from "react";
import { cn } from "@/lib/utilities/cn";

export function StudioCard({
  variant = "default",
  className,
  children,
}: {
  variant?: "default" | "secondary" | "interactive" | "concrete";
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "relative rounded-lg p-6",
        variant === "concrete"
          ? "border border-concrete-ink/15 bg-concrete text-concrete-ink"
          : variant === "secondary"
          ? "glass-metal-subtle text-text-primary"
          : "glass-metal hud-corners text-text-primary",
        variant === "interactive" &&
          "scanline-surface transition-all duration-300 hover:border-accent/55 hover:shadow-[0_18px_42px_-16px_rgba(224,101,47,0.28)]",
        className
      )}
    >
      {children}
    </div>
  );
}
