"use client";

import React, { useState } from "react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import { tabElementId, UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { GalleryItem } from "@/lib/types/domain";
import { inputBaseClass } from "@/components/ui/FormField";
import {
  galleryCategories,
  galleryEvents,
  matchExisting,
} from "@/lib/utilities/gallery";

/** Not a possible category name, which needs two characters. */
const ALL = "*";

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const [chosenCategory, setCategory] = useState(ALL);
  const [chosenEvent, setEvent] = useState(ALL);
  const [openId, setOpenId] = useState<string | null>(null);

  const categories = galleryCategories(items);
  const events = galleryEvents(items);
  // The CMS can rename or empty a choice while the page is open
  const category = categories.includes(chosenCategory) ? chosenCategory : ALL;
  const event = events.includes(chosenEvent) ? chosenEvent : ALL;
  const filtered = items.filter(
    (item) =>
      (category === ALL ||
        matchExisting(item.category, categories) === category) &&
      (event === ALL || matchExisting(item.event_name ?? "", events) === event),
  );
  const showAll = () => {
    setCategory(ALL);
    setEvent(ALL);
  };

  return (
    <>
      <div className="mb-gutter-xl flex flex-col gap-gutter-lg">
        <div className="border-b border-soft-border">
          <UnderlineTabs
            tabs={[
              { id: ALL, label: "All Photos" },
              ...categories.map((id) => ({ id, label: id })),
            ]}
            active={category}
            onChange={setCategory}
            label="Gallery categories"
            panelId="gallery-grid"
          />
        </div>
        {events.length > 0 && (
          <label className="flex w-full flex-col gap-gutter-xs font-label text-label-lg text-on-surface sm:max-w-xs">
            Event
            <select
              value={event}
              onChange={(e) => setEvent(e.target.value)}
              className={inputBaseClass}
            >
              <option value={ALL}>All events</option>
              {events.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div
        id="gallery-grid"
        role="tabpanel"
        aria-labelledby={tabElementId("gallery-grid", category)}
      >
        {filtered.length === 0 ? (
          <div className="flex flex-col items-start gap-gutter-md py-gutter-lg">
            <p className="font-body text-body-md text-on-surface-variant">
              No photos match this category and event.
            </p>
            <Button type="button" variant="secondary" onClick={showAll}>
              Show all photos
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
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
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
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
                  <span className="min-w-0 break-words font-headline text-title-md text-on-surface">
                    {item.title}
                  </span>
                  <span className="max-w-[50%] break-words text-right font-mono text-mono-sm uppercase text-outline">
                    {item.category}
                  </span>
                </span>
                {item.event_name && (
                  <span className="w-full break-words font-body text-body-md text-on-surface-variant">
                    {item.event_name}
                  </span>
                )}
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
          caption: [item.event_name, item.caption].filter(Boolean).join(" · "),
          isVideo: item.media_type === "video",
        }))}
      />
    </>
  );
}
