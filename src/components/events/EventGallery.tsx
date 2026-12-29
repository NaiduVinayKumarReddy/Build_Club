"use client";

import React, { useState } from "react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import { PhotoViewer } from "@/components/ui/PhotoViewer";
import type { EventPhoto } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

const FIRST_BATCH = 9;

/** The opening photo runs large, the rest follow on an even grid. */
export function EventGallery({ photos, eventTitle }: { photos: EventPhoto[]; eventTitle: string }) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const altFor = (photo: EventPhoto, index: number) =>
    photo.alt || photo.caption || `Photo ${index + 1} from ${eventTitle}`;
  const visible = showAll ? photos : photos.slice(0, FIRST_BATCH);
  // A lead photo needs neighbours to sit beside
  // A large photo takes four places in rows of three, so it only fills them evenly for 3, 6, 9…
  const hasLead = photos.length % 3 === 0 || photos.length > FIRST_BATCH;

  return (
    <div className="flex flex-col items-start gap-gutter-lg">
      <ul
        className={cn(
          "grid w-full grid-cols-1 gap-gutter-md sm:grid-cols-2",
          photos.length > 2 && photos.length !== 4 && "lg:grid-cols-3"
        )}
      >
        {visible.map((photo, index) => (
          <li
            key={photo.id}
            className={cn(hasLead && index === 0 && "sm:col-span-2 lg:row-span-2")}
          >
            <figure className="flex h-full flex-col gap-gutter-sm">
              <button
                type="button"
                onClick={() => setOpenId(photo.id)}
                aria-label={`Open photo: ${altFor(photo, index)}`}
                className={cn(
                  "group relative block w-full flex-1 overflow-hidden rounded-md border border-soft-border",
                  "aspect-[4/3]"
                )}
              >
                <CinematicImage
                  src={photo.url}
                  alt=""
                  fill
                  sizes={
                    hasLead && index === 0
                      ? "(max-width: 1200px) 100vw, 780px"
                      : "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 380px"
                  }
                  className="object-cover transition-transform duration-surface-enter ease-surface-enter group-hover:scale-[1.02]"
                />
              </button>
              {photo.caption && (
                <figcaption className="font-body text-body-sm text-on-surface-variant">
                  {photo.caption}
                </figcaption>
              )}
            </figure>
          </li>
        ))}
      </ul>
      {!showAll && photos.length > FIRST_BATCH && (
        <Button type="button" variant="secondary" onClick={() => setShowAll(true)}>
          Show all {photos.length} photos
        </Button>
      )}
      <PhotoViewer
        openId={openId}
        onChange={setOpenId}
        photos={photos.map((photo, index) => ({
          id: photo.id,
          src: photo.url,
          alt: altFor(photo, index),
          title: photo.caption || eventTitle,
          caption: `Photo ${index + 1} of ${photos.length}`,
        }))}
      />
    </div>
  );
}
