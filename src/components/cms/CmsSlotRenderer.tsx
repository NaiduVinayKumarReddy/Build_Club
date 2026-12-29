import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { CmsComponentBlock, CmsTargetSlot } from "@/lib/types/domain";

function CtaAction({ label, href }: { label?: string | null; href?: string | null }) {
  if (!label || !href) return null;
  const isExternal = /^https?:\/\//i.test(href);
  const cls =
    "inline-flex w-fit items-center gap-2 rounded bg-accent px-5 py-2.5 font-label text-label-lg text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary";

  if (isExternal) {
    return (
      <a href={href} target="_blank" rel="noreferrer" className={cls}>
        <span>{label}</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    );
  }

  return (
    <Link href={href} className={cls}>
      <span>{label}</span>
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </Link>
  );
}

export function CmsSlotRenderer({
  components,
  slot,
}: {
  components: CmsComponentBlock[];
  slot: CmsTargetSlot;
}) {
  const blocks = components.filter((c) => c.is_visible && c.target_slot === slot);
  if (blocks.length === 0) return null;

  return (
    <>
      {blocks.map((block) => (
        <section
          key={block.id}
          data-cms-component={block.id}
          className="border-y border-border bg-surface-secondary/40 py-[clamp(24px,3.2vw,42px)]"
        >
          <div className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg">
            {block.component_type === "banner" && (
              <div className="flex flex-col justify-between gap-4 rounded-md border border-accent/40 bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
                <div className="max-w-2xl">
                  {block.eyebrow && (
                    <span className="font-mono text-[11px] font-bold uppercase tracking-widest text-accent-secondary">
                      {block.eyebrow}
                    </span>
                  )}
                  <h2 className="mt-1 font-display text-2xl font-semibold text-text-primary sm:text-3xl">
                    {block.title}
                  </h2>
                  {(block.subtitle || block.body) && (
                    <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                      {block.subtitle || block.body}
                    </p>
                  )}
                </div>
                <CtaAction label={block.cta_label} href={block.cta_href} />
              </div>
            )}

            {block.component_type === "callout_cta" && (
              <div className="rounded-md border border-border bg-surface p-6 sm:p-8">
                {block.eyebrow && (
                  <span className="font-mono text-[11px] uppercase tracking-widest text-accent-text">
                    {block.eyebrow}
                  </span>
                )}
                <h2 className="mt-1.5 font-display text-[clamp(24px,3.4vw,40px)] font-semibold leading-tight text-text-primary">
                  {block.title}
                </h2>
                {block.subtitle && (
                  <p className="mt-2 text-base font-medium text-text-primary">{block.subtitle}</p>
                )}
                {block.body && (
                  <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-secondary whitespace-pre-wrap">
                    {block.body}
                  </p>
                )}
                <div className="mt-5">
                  <CtaAction label={block.cta_label} href={block.cta_href} />
                </div>
              </div>
            )}

            {block.component_type === "rich_text" && (
              <div className="rounded-md border border-border bg-surface p-6 sm:p-8">
                {block.eyebrow && (
                  <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                    {block.eyebrow}
                  </span>
                )}
                <h2 className="mt-1 font-display text-2xl font-semibold text-text-primary sm:text-3xl">
                  {block.title}
                </h2>
                {block.subtitle && (
                  <p className="mt-2 text-base text-text-secondary">{block.subtitle}</p>
                )}
                {block.body && (
                  <div className="mt-4 text-sm leading-relaxed text-text-primary whitespace-pre-wrap">
                    {block.body}
                  </div>
                )}
                <div className="mt-5">
                  <CtaAction label={block.cta_label} href={block.cta_href} />
                </div>
              </div>
            )}

            {block.component_type === "media_split" && (
              <div className="grid grid-cols-1 items-center gap-8 rounded-md border border-border bg-surface p-6 lg:grid-cols-12 lg:p-8">
                <div className="flex flex-col gap-3 lg:col-span-7">
                  {block.eyebrow && (
                    <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                      {block.eyebrow}
                    </span>
                  )}
                  <h2 className="font-display text-2xl font-semibold text-text-primary sm:text-3xl">
                    {block.title}
                  </h2>
                  {block.subtitle && (
                    <p className="text-base font-medium text-text-primary">{block.subtitle}</p>
                  )}
                  {block.body && (
                    <p className="text-sm leading-relaxed text-text-secondary whitespace-pre-wrap">
                      {block.body}
                    </p>
                  )}
                  <div className="pt-2">
                    <CtaAction label={block.cta_label} href={block.cta_href} />
                  </div>
                </div>
                {block.image_url && (
                  <div className="relative h-64 overflow-hidden rounded-md border border-border bg-surface-secondary lg:col-span-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={block.image_url}
                      alt={block.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                )}
              </div>
            )}

            {block.component_type === "feature_grid" && (
              <div className="flex flex-col gap-6">
                <div>
                  {block.eyebrow && (
                    <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                      {block.eyebrow}
                    </span>
                  )}
                  <h2 className="mt-1 font-display text-2xl font-semibold text-text-primary sm:text-3xl">
                    {block.title}
                  </h2>
                  {(block.subtitle || block.body) && (
                    <p className="mt-2 max-w-2xl text-sm text-text-secondary">
                      {block.subtitle || block.body}
                    </p>
                  )}
                </div>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {block.items.map((item, i) => (
                    <div
                      key={`${item.title}-${i}`}
                      className="rounded-md border border-border bg-surface p-5"
                    >
                      {item.badge && (
                        <span className="inline-block rounded border border-border bg-surface-secondary px-2 py-0.5 font-mono text-[10px] uppercase text-accent-text">
                          {item.badge}
                        </span>
                      )}
                      <h3 className="mt-2 font-display text-lg font-semibold text-text-primary">
                        {item.title}
                      </h3>
                      {item.detail && (
                        <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {block.component_type === "faq_list" && (
              <div className="flex flex-col gap-4 rounded-md border border-border bg-surface p-6 sm:p-8">
                <div>
                  {block.eyebrow && (
                    <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                      {block.eyebrow}
                    </span>
                  )}
                  <h2 className="mt-1 font-display text-2xl font-semibold text-text-primary">
                    {block.title}
                  </h2>
                </div>
                <div className="divide-y divide-border">
                  {block.items.map((item, i) => (
                    <div key={`${item.title}-${i}`} className="py-3.5 first:pt-0 last:pb-0">
                      <h3 className="font-display text-base font-semibold text-text-primary">
                        {item.title}
                      </h3>
                      {item.detail && (
                        <p className="mt-1 text-sm text-text-secondary">{item.detail}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {block.component_type === "stats_strip" && (
              <div className="rounded-md border border-border bg-surface p-6">
                {(block.eyebrow || block.title) && (
                  <div className="mb-4">
                    {block.eyebrow && (
                      <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
                        {block.eyebrow}
                      </span>
                    )}
                    {block.title && (
                      <h2 className="mt-1 font-display text-xl font-semibold text-text-primary">
                        {block.title}
                      </h2>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  {block.items.map((item, i) => (
                    <div
                      key={`${item.title}-${i}`}
                      className="rounded-md border border-border bg-surface-secondary p-4"
                    >
                      <p className="font-display text-2xl font-semibold text-accent-text tabular-nums">
                        {item.title}
                      </p>
                      {item.detail && (
                        <p className="mt-1 font-mono text-xs uppercase text-text-secondary">
                          {item.detail}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      ))}
    </>
  );
}
