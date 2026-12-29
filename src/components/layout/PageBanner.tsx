import React from "react";

/** Mist Mint page header shared by every inner page. */
export function PageBanner({
  eyebrow,
  title,
  description,
}: {
  eyebrow: string;
  title: string;
  description: string;
}) {
  return (
    <section className="border-b border-soft-border bg-mist-mint">
      <div className="mx-auto max-w-[1200px] px-gutter-md py-section-sm md:px-gutter-lg md:py-section-md">
        <div className="flex max-w-3xl flex-col gap-gutter-sm">
          <span className="font-mono text-mono-sm uppercase text-on-surface-variant">{eyebrow}</span>
          <h1 className="text-balance font-display text-display-md-mobile text-on-mist-mint md:text-display-lg">
            {title}
          </h1>
          <p className="text-pretty font-body text-body-lg text-on-surface-variant">{description}</p>
        </div>
      </div>
    </section>
  );
}
