import React from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export interface ComingSoonPanelProps {
  title: string;
  description: string;
  ctaHref?: string;
  ctaLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
}

/** Centred empty state: says what will appear here and offers a next step. */
export function ComingSoonPanel({
  title,
  description,
  ctaHref,
  ctaLabel,
  secondaryHref,
  secondaryLabel,
}: ComingSoonPanelProps) {
  return (
    <div className="py-section-sm md:py-section-md">
      <div className="mx-auto flex max-w-xl flex-col items-center gap-gutter-md rounded-md border border-soft-border bg-clean-off-white p-gutter-xl text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-sm border border-soft-border bg-mist-mint text-on-mist-mint">
          <Icon name="calendar_today" size={24} />
        </div>
        <div className="flex flex-col gap-gutter-xs">
          <h2 className="font-headline text-headline-md text-on-surface">{title}</h2>
          <p className="text-pretty font-body text-body-md text-on-surface-variant">{description}</p>
        </div>
        {(ctaHref || secondaryHref) && (
          <div className="flex flex-wrap items-center justify-center gap-gutter-md pt-gutter-xs">
            {secondaryHref && secondaryLabel && (
              <ButtonLink href={secondaryHref} variant="secondary">
                {secondaryLabel}
              </ButtonLink>
            )}
            {ctaHref && ctaLabel && <ButtonLink href={ctaHref}>{ctaLabel}</ButtonLink>}
          </div>
        )}
      </div>
    </div>
  );
}
