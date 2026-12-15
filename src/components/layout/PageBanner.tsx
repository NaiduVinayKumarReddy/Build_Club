import React from "react";
import { LineMaskReveal } from "@/components/motion/Reveal";

export function PageBanner({
  eyebrow,
  title,
  description,
  serial,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  serial?: string;
  children?: React.ReactNode;
}) {
  return (
    <section className="atelier-grid relative overflow-hidden border-b border-border bg-surface-secondary/75 py-14 lg:py-20">
      {/* Subtle Copper Rim Atmospheric Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 h-72 w-[520px] rounded-full opacity-25 blur-3xl"
        style={{
          background: "radial-gradient(circle, rgba(224,101,47,0.45), transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-[1440px] flex-col gap-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span
              className="h-2 w-2 rounded-full bg-accent-secondary shadow-[0_0_8px_#C6F24E]"
              aria-hidden="true"
            />
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
              {eyebrow}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="hidden font-mono text-[10px] tracking-widest text-text-muted sm:inline">
              16.54° N, 81.52° E
            </span>
            {serial && (
              <span className="glass-metal-subtle rounded px-2.5 py-1 font-mono text-[11px] text-titanium tabular-nums">
                {serial}
              </span>
            )}
          </div>
        </div>

        <div className="flex max-w-4xl flex-col gap-3">
          <LineMaskReveal>
            <h1 className="font-display text-4xl font-bold leading-[0.98] tracking-[-0.035em] text-soft-white sm:text-5xl lg:text-[62px]">
              {title}
            </h1>
          </LineMaskReveal>
          <p className="max-w-2xl text-base leading-relaxed text-titanium sm:text-lg">
            {description}
          </p>
        </div>

        {children}
      </div>
    </section>
  );
}
