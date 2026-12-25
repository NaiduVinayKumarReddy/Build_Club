import React from "react";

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
    <section className="atelier-grid relative overflow-hidden border-b border-border bg-surface-secondary/75 py-[clamp(22px,3vw,38px)]">
      <div className="relative z-10 mx-auto flex max-w-[1360px] flex-col gap-4 px-[clamp(16px,4vw,48px)]">
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
          <div className={rightSlot ? "flex flex-col gap-2.5 lg:col-span-7" : "flex max-w-4xl flex-col gap-2.5 lg:col-span-12"}>
            <span className="font-mono text-xs uppercase tracking-[0.2em] text-accent-secondary">
              {eyebrow}
            </span>

            <h1 className="font-display text-[clamp(34px,5vw,66px)] font-bold leading-[0.98] tracking-[-0.035em] text-soft-white [text-wrap:balance]">
              {title}
            </h1>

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
