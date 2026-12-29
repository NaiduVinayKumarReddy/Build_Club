"use client";

import React, { useEffect, useRef } from "react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Icon } from "@/components/ui/Icon";

export interface ViewerPhoto {
  id: string;
  src: string;
  alt: string;
  title: string;
  caption?: string;
  isVideo?: boolean;
}

const iconButton =
  "inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded border border-soft-border bg-surface text-on-surface transition-colors duration-state-change ease-state-change hover:bg-mist-mint focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

/** Full-size photo dialog. Arrow keys move between photos, Escape closes. */
export function PhotoViewer({
  photos,
  openId,
  onChange,
}: {
  photos: ViewerPhoto[];
  openId: string | null;
  onChange: (id: string | null) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const index = photos.findIndex((p) => p.id === openId);
  const current = index >= 0 ? photos[index] : null;

  // The native dialog traps focus, closes on Escape and returns focus to the photo
  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (current && !el.open) el.showModal();
    if (!current && el.open) el.close();
  }, [current]);

  const step = (by: number) => {
    if (photos.length > 1) onChange(photos[(index + by + photos.length) % photos.length].id);
  };

  return (
    <dialog
      ref={dialog}
      aria-labelledby="lightbox-title"
      onClose={() => onChange(null)}
      onClick={(e) => {
        if (e.target === e.currentTarget) onChange(null);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight") step(1);
        if (e.key === "ArrowLeft") step(-1);
      }}
      className="surface-dialog m-auto w-[calc(100%-32px)] max-w-4xl overflow-hidden rounded-md border border-soft-border bg-surface backdrop:bg-deep-workshop-ink/90"
    >
      {current && (
        <>
          <div className="flex items-center justify-between gap-gutter-md border-b border-soft-border px-gutter-md py-gutter-sm">
            <div className="min-w-0">
              <h2 id="lightbox-title" className="font-headline text-title-md text-on-surface">
                {current.title}
              </h2>
              {current.caption && (
                <p className="font-mono text-mono-sm text-outline">{current.caption}</p>
              )}
            </div>
            <div className="flex gap-gutter-sm">
              {photos.length > 1 && (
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
                onClick={() => onChange(null)}
                className={iconButton}
              >
                <Icon name="close" size={20} />
              </button>
            </div>
          </div>
          <div className="relative h-[75vh] max-h-[620px] bg-clean-off-white">
            {current.isVideo ? (
              <video src={current.src} controls className="h-full w-full object-contain" />
            ) : (
              <CinematicImage
                key={current.id}
                src={current.src}
                alt={current.alt}
                fill
                sizes="(max-width: 900px) 100vw, 896px"
                className="object-contain"
              />
            )}
          </div>
        </>
      )}
    </dialog>
  );
}
