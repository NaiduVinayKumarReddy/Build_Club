import React from "react";
import { cn } from "@/lib/utilities/cn";

/** Flat bordered panel. Keeps the earlier props so existing callers stay valid. */
export function TiltCard({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  hudCorners?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-md border border-soft-border bg-clean-off-white",
        className
      )}
    >
      {children}
    </div>
  );
}
