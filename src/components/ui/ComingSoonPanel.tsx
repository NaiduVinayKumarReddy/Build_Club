import React from "react";
import Link from "next/link";
import { ArrowRight, Clock3 } from "lucide-react";
import { cn } from "@/lib/utilities/cn";

export interface ComingSoonPanelProps {
  eyebrow?: string;
  title?: string;
  description?: string;
  ctaHref?: string;
  ctaLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  compact?: boolean;
  className?: string;
}

/**
 * Token-driven "Coming Soon" placeholder card for sections awaiting finalized club details.
 */
export function ComingSoonPanel({
  eyebrow = "COMING SOON",
  title = "Details will be updated shortly.",
  description = "We are finalizing verified club details with our organizers and mentors. Check back soon or reach out to join the upcoming cohort.",
  ctaHref,
  ctaLabel,
  secondaryHref,
  secondaryLabel,
  compact = false,
  className,
}: ComingSoonPanelProps) {
  if (compact) {
    return (
      <div
        className={cn(
          "glass-metal-subtle flex flex-col justify-between gap-2.5 rounded-lg p-4",
          className
        )}
      >
        <div className="flex items-center gap-2">
          <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border border-border-strong bg-surface text-accent-text">
            <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-accent-secondary">
            {eyebrow}
          </span>
        </div>
        <p className="font-display text-base font-bold text-text-primary">{title}</p>
        <p className="text-sm leading-relaxed text-text-secondary [text-wrap:pretty]">
          {description}
        </p>
        {ctaHref && ctaLabel && (
          <Link
            href={ctaHref}
            className="mt-1 inline-flex w-fit items-center gap-1.5 font-mono text-xs font-semibold text-accent-text transition-colors hover:text-accent"
          >
            <span>{ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        "glass-metal hud-corners relative overflow-hidden rounded-lg p-6 sm:p-10",
        className
      )}
    >
      <div className="flex max-w-2xl flex-col gap-3.5">
        <div className="inline-flex w-fit items-center gap-2 rounded border border-border-strong bg-surface-secondary px-3 py-1 font-mono text-xs font-semibold uppercase tracking-[0.16em] text-accent-secondary">
          <Clock3 className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{eyebrow}</span>
        </div>

        <h3 className="font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl [text-wrap:balance]">
          {title}
        </h3>

        <p className="text-sm leading-relaxed text-text-secondary sm:text-base [text-wrap:pretty]">
          {description}
        </p>

        {(ctaHref || secondaryHref) && (
          <div className="mt-2 flex flex-wrap items-center gap-3">
            {ctaHref && ctaLabel && (
              <Link
                href={ctaHref}
                className="anamorphic-btn inline-flex min-h-[44px] items-center gap-2 rounded border border-accent bg-accent px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-on-accent transition-colors hover:bg-accent-hover"
              >
                <span>{ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            )}
            {secondaryHref && secondaryLabel && (
              <Link
                href={secondaryHref}
                className="glass-metal-subtle inline-flex min-h-[44px] items-center gap-2 rounded px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-text-primary transition-colors hover:border-accent-secondary"
              >
                <span>{secondaryLabel}</span>
              </Link>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
