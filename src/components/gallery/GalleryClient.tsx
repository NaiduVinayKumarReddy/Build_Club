"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ImageOff, Play, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Badge } from "@/components/ui/Badge";
import { playUiTickSound } from "@/lib/audio/forge-audio";
import type { GalleryItem } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

const CATEGORIES = ["all", "Studio Life", "Hackathons", "Hardware Builds", "Workshops"];

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const { reduceEffects, soundEnabled } = useCinematic();
  const [category, setCategory] = useState("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const swipeStartX = useRef<number | null>(null);

  const filtered = useMemo(() => {
    if (category === "all") return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIndex(null);
      if (e.key === "ArrowRight") {
        setActiveIndex((prev) => (prev === null ? null : (prev + 1) % filtered.length));
      }
      if (e.key === "ArrowLeft") {
        setActiveIndex((prev) =>
          prev === null ? null : (prev - 1 + filtered.length) % filtered.length
        );
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [activeIndex, filtered.length]);

  const activeItem = activeIndex !== null ? filtered[activeIndex] ?? null : null;

  return (
    <div className="flex flex-col gap-8">
      {/* Contact-Sheet Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  if (soundEnabled) playUiTickSound();
                  setCategory(cat);
                  setActiveIndex(null);
                }}
                className={cn(
                  "rounded px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer",
                  active
                    ? "bg-accent text-obsidian"
                    : "glass-metal-subtle text-titanium hover:text-soft-white"
                )}
              >
                {cat === "all" ? "ALL FRAMES" : cat}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-[11px] text-text-muted tabular-nums">
          CONTACT SHEET // {String(filtered.length).padStart(2, "0")} STILLS
        </span>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-metal flex flex-col items-center gap-3 rounded-lg p-12 text-center">
          <ImageOff className="h-9 w-9 text-text-muted" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-soft-white">
            No visual artifacts in this category
          </h2>
          <p className="text-sm text-titanium">
            Switch to ALL FRAMES or upload media from the Admin Gallery workspace.
          </p>
        </div>
      ) : (
        /* Cinematic Contact-Sheet Grid with Depth-of-Field Hover Isolation */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {filtered.map((item, idx) => {
            const isWide = idx % 5 === 0 || idx % 5 === 3;
            const dimmed = !reduceEffects && hoveredId !== null && hoveredId !== item.id;

            return (
              <button
                key={item.id}
                type="button"
                data-cursor="VIEW"
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => {
                  if (soundEnabled) playUiTickSound();
                  setActiveIndex(idx);
                }}
                className={cn(
                  "glass-metal hud-corners group relative overflow-hidden rounded-lg text-left transition-all duration-500 cursor-pointer",
                  isWide ? "md:col-span-7" : "md:col-span-5",
                  dimmed && "opacity-45 blur-[1.2px]"
                )}
              >
                <div className="relative h-72 w-full overflow-hidden bg-surface-secondary sm:h-80">
                  <CinematicImage
                    src={item.thumbnail_url || item.media_url}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 55vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent opacity-85 transition-opacity group-hover:opacity-95" />

                  <div className="absolute top-3.5 left-3.5 flex items-center gap-2">
                    <Badge variant="neutral">
                      FRM {"//"} {String(idx + 1).padStart(2, "0")}
                    </Badge>
                    <Badge variant="secondary">{item.category}</Badge>
                  </div>

                  {item.media_type === "video" && (
                    <span className="absolute top-3.5 right-3.5 inline-flex h-9 w-9 items-center justify-center rounded border border-accent bg-obsidian/90 text-accent">
                      <Play className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}

                  <div className="absolute right-5 bottom-4 left-5">
                    <span className="font-mono text-[10px] uppercase tracking-widest text-accent-secondary">
                      {item.captured_label}
                    </span>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-soft-white">
                      {item.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-xs text-titanium">{item.caption}</p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Film-Frame Cinema Lightbox (portaled to document.body for exact viewport framing) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {activeItem && activeIndex !== null && (
              <motion.div
                initial={reduceEffects ? false : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reduceEffects ? undefined : { opacity: 0 }}
                transition={{ duration: 0.28 }}
                role="dialog"
                aria-modal="true"
                aria-label={activeItem.title}
                className="fixed inset-0 z-50 flex items-center justify-center bg-obsidian/95 p-4 backdrop-blur-md sm:p-8"
              >
                <div
                  onPointerDown={(e) => {
                    swipeStartX.current = e.clientX;
                  }}
                  onPointerUp={(e) => {
                    if (swipeStartX.current === null) return;
                    const dx = e.clientX - swipeStartX.current;
                    swipeStartX.current = null;
                    if (Math.abs(dx) > 48) {
                      setActiveIndex(
                        dx < 0
                          ? (activeIndex + 1) % filtered.length
                          : (activeIndex - 1 + filtered.length) % filtered.length
                      );
                    }
                  }}
                  className="glass-metal hud-corners relative flex w-full max-w-5xl flex-col overflow-hidden rounded-lg"
                >
                  {/* Top Cinema Slate Header */}
                  <div className="flex items-center justify-between border-b border-border bg-obsidian/90 px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <Badge variant="secondary">{activeItem.category}</Badge>
                      <span className="font-mono text-xs text-titanium tabular-nums">
                        FRAME {String(activeIndex + 1).padStart(2, "0")} /{" "}
                        {String(filtered.length).padStart(2, "0")}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(null)}
                      aria-label="Close lightbox"
                      className="inline-flex h-9 w-9 items-center justify-center rounded border border-border bg-surface-secondary text-soft-white hover:border-accent cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  {/* 2.39:1 Framed Viewport */}
                  <div className="relative h-[58vh] w-full border-y-8 border-obsidian bg-[#060908]">
                    {activeItem.media_type === "video" ? (
                      <video
                        src={activeItem.media_url}
                        controls
                        className="h-full w-full object-contain"
                      />
                    ) : (
                      <CinematicImage
                        src={activeItem.media_url}
                        alt={activeItem.title}
                        fill
                        sizes="90vw"
                        className="object-contain"
                      />
                    )}

                    {filtered.length > 1 && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveIndex((activeIndex - 1 + filtered.length) % filtered.length)
                          }
                          aria-label="Previous frame"
                          className="glass-metal-subtle absolute top-1/2 left-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded text-soft-white hover:border-accent cursor-pointer"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveIndex((activeIndex + 1) % filtered.length)}
                          aria-label="Next frame"
                          className="glass-metal-subtle absolute top-1/2 right-3 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded text-soft-white hover:border-accent cursor-pointer"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-obsidian/90 p-5">
                    <div>
                      <h3 className="font-display text-lg font-bold text-soft-white">
                        {activeItem.title}
                      </h3>
                      <p className="mt-1 text-sm text-titanium">{activeItem.caption}</p>
                    </div>
                    <span className="font-mono text-[10px] tracking-widest text-text-muted">
                      SWIPE OR PRESS ← → TO STEP FRAMES
                    </span>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
