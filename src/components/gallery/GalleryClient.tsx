"use client";

import React, { useState } from "react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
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

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const [category, setCategory] = useState<Category>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  const filtered = category === "all" ? items : items.filter((i) => i.category === category);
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
                className="reveal group flex flex-col gap-gutter-sm rounded-md text-left"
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

      <PhotoViewer
        openId={openId}
        onChange={setOpenId}
        photos={filtered.map((item) => ({
          id: item.id,
          src: item.media_url,
          alt: item.title,
          title: item.title,
          caption: item.caption,
          isVideo: item.media_type === "video",
        }))}
      />
    </>
  );
}
