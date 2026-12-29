"use client";

import React, { useEffect, useRef, useState } from "react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { GalleryItem } from "@/lib/types/domain";

type Category = "all" | GalleryItem["category"];

const TABS: Array<{ id: Category; label: string }> = [
  { id: "all", label: "All Photos" },
  { id: "Studio Life", label: "Studio Life" },
  { id: "Hackathons", label: "Hackathons" },
  { id: "Hardware Builds", label: "Hardware Builds" },
  { id: "Workshops", label: "Workshops" },
];

const iconButton =
  "inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded border border-soft-border bg-surface text-on-surface hover:bg-mist-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const [category, setCategory] = useState<Category>("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);

  const filtered = category === "all" ? items : items.filter((i) => i.category === category);
  const index = filtered.findIndex((i) => i.id === openId);
  const current = index >= 0 ? filtered[index] : null;

  // The native dialog traps focus, closes on Escape and returns focus to the photo
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (current && !el.open) el.showModal();
    if (!current && el.open) el.close();
  }, [current]);

  const step = (by: number) =>
    setOpenId(filtered[(index + by + filtered.length) % filtered.length].id);

  return (
    <>
      <div className="mb-gutter-xl border-b border-soft-border">
        <UnderlineTabs
          tabs={TABS}
          active={category}
          onChange={setCategory}
          label="Gallery categories"
          panelId="gallery-grid"
        />
      </div>

      <div id="gallery-grid" role="tabpanel" aria-labelledby={`gallery-grid-tab-${category}`}>
        {filtered.length === 0 ? (
          <div className="flex flex-col items-start gap-gutter-md py-gutter-lg">
            <p className="font-body text-body-md text-on-surface-variant">
              No photos in this category yet.
            </p>
            <Button type="button" variant="secondary" onClick={() => setCategory("all")}>
              Show all photos
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((item, position) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setOpenId(item.id)}
                className="group flex flex-col gap-gutter-sm rounded-md text-left"
              >
                <span className="relative block w-full overflow-hidden rounded-md border border-soft-border bg-clean-off-white">
                  <span className="block aspect-[4/3]">
                    <CinematicImage
                      src={item.thumbnail_url || item.media_url}
                      alt=""
                      fill
                      priority={position < 3}
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 370px"
                      className="object-cover transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
                    />
                  </span>
                  {item.media_type === "video" && (
                    <span className="absolute bottom-gutter-sm left-gutter-sm inline-flex items-center rounded-sm bg-primary p-gutter-xs text-on-primary">
                      <Icon name="play_arrow" size={20} />
                      <span className="sr-only">Video</span>
                    </span>
                  )}
                </span>
                <span className="flex w-full items-baseline justify-between gap-gutter-sm">
                  <span className="font-headline text-title-md text-on-surface">{item.title}</span>
                  <span className="font-mono text-mono-sm uppercase text-outline">
                    {item.category}
                  </span>
                </span>
              </button>
            ))}
          </div>
        )}
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="lightbox-title"
        onClose={() => setOpenId(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setOpenId(null);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") step(1);
          if (e.key === "ArrowLeft") step(-1);
        }}
        className="m-auto w-[calc(100%-32px)] max-w-4xl overflow-hidden rounded-md border border-soft-border bg-surface backdrop:bg-deep-workshop-ink/90"
      >
        {current && (
          <>
            <div className="flex items-center justify-between gap-gutter-md border-b border-soft-border px-gutter-md py-gutter-sm">
              <div className="min-w-0">
                <h2 id="lightbox-title" className="font-headline text-title-md text-on-surface">
                  {current.title}
                </h2>
                <p className="font-mono text-mono-sm text-outline">{current.caption}</p>
              </div>
              <div className="flex gap-gutter-sm">
                {filtered.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Previous photo"
                      onClick={() => step(-1)}
                      className={iconButton}
                    >
                      <Icon name="chevron_left" size={20} />
                    </button>
                    <button
                      type="button"
                      aria-label="Next photo"
                      onClick={() => step(1)}
                      className={iconButton}
                    >
                      <Icon name="chevron_right" size={20} />
                    </button>
                  </>
                )}
                <button
                  type="button"
                  aria-label="Close photo viewer"
                  onClick={() => setOpenId(null)}
                  className={iconButton}
                >
                  <Icon name="close" size={20} />
                </button>
              </div>
            </div>
            <div className="relative h-[75vh] max-h-[620px] bg-clean-off-white">
              {current.media_type === "video" ? (
                <video src={current.media_url} controls className="h-full w-full object-contain" />
              ) : (
                <CinematicImage
                  key={current.id}
                  src={current.media_url}
                  alt={current.title}
                  fill
                  sizes="(max-width: 900px) 100vw, 896px"
                  className="object-contain"
                />
              )}
            </div>
          </>
        )}
      </dialog>
    </>
  );
}
