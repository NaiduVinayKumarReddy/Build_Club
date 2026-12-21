import React from "react";
import { LineMaskReveal } from "@/components/motion/Reveal";

export function PageBanner({
  eyebrow,
  title,
  description,
  rightSlot,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  serial?: string;
  rightSlot?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <section className="atelier-grid relative overflow-hidden border-b border-border bg-surface-secondary/75 py-[clamp(36px,4.5vw,64px)]">
      {/* Subtle Copper Rim Atmospheric Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 right-1/4 h-72 w-[520px] rounded-full opacity-18 dark:opacity-25 blur-3xl"
        style={{
          background: "radial-gradient(circle, rgba(224,101,47,0.42), transparent 70%)",
        }}
      />

      <div className="relative z-10 mx-auto flex max-w-[1360px] flex-col gap-6 px-[clamp(16px,4vw,48px)]">
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className={rightSlot ? "flex flex-col gap-4 lg:col-span-7" : "flex max-w-4xl flex-col gap-4 lg:col-span-12"}>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
              {eyebrow}
            </span>

            <LineMaskReveal>
              <h1 className="font-display text-[clamp(34px,5vw,66px)] font-bold leading-[0.98] tracking-[-0.035em] text-soft-white [text-wrap:balance]">
                {title}
              </h1>
            </LineMaskReveal>

            <p className="max-w-2xl text-[clamp(15px,1.15vw,18px)] leading-relaxed text-titanium [text-wrap:pretty]">
              {description}
            </p>
          </div>

          {rightSlot && <div className="lg:col-span-5">{rightSlot}</div>}
        </div>

        {children}
      </div>
    </section>
  );
}
