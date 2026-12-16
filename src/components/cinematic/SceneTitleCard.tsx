import React from "react";

export function SceneTitleCard({
  eyebrow,
  title,
}: {
  eyebrow: string;
  title: string;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-4">
      <div className="flex flex-col gap-1">
        <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-accent-secondary">
          {eyebrow}
        </span>
        <h2 className="font-display text-[clamp(32px,4.5vw,60px)] font-bold tracking-tight text-soft-white [text-wrap:balance]">
          {title}
        </h2>
      </div>
    </div>
  );
}
