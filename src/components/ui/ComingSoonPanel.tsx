import React from "react";
import { ButtonLink } from "@/components/ui/Button";

export interface ComingSoonPanelProps {
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

/** Empty state: says what will appear here and offers a next step. */
export function ComingSoonPanel({
  title,
  description,
  ctaHref,
  ctaLabel,
  secondaryHref,
  secondaryLabel,
}: ComingSoonPanelProps) {
  return (
    <div className="flex max-w-3xl flex-col items-start gap-gutter-md border-l-4 border-signal py-gutter-sm pl-gutter-lg md:pl-gutter-xl">
      <h2 className="text-balance font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
        {title}
      </h2>
      <p className="max-w-[56ch] text-pretty font-body text-body-lg text-on-surface-variant">
        {description}
      </p>
      {(ctaHref || secondaryHref) && (
        <div className="flex flex-wrap items-center gap-gutter-md pt-gutter-sm">
          {ctaHref && ctaLabel && <ButtonLink href={ctaHref}>{ctaLabel}</ButtonLink>}
          {secondaryHref && secondaryLabel && (
            <ButtonLink href={secondaryHref} variant="secondary">
              {secondaryLabel}
            </ButtonLink>
          )}
        </div>
      )}
    </div>
  );
}
