"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ImageOff, Play, X } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Badge } from "@/components/ui/Badge";
import type { GalleryItem } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

const CATEGORIES = ["all", "Studio Life", "Hackathons", "Hardware Builds", "Workshops"];

export function GalleryClient({ items }: { items: GalleryItem[] }) {
  const { reduceEffects } = useCinematic();
  const [category, setCategory] = useState("all");
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [mobileCenteredId, setMobileCenteredId] = useState<string | null>(null);
  const cardRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const swipeStartX = useRef<number | null>(null);

  const filtered = useMemo(() => {
    if (category === "all") return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  // Mobile (<768px): auto-scan whichever card is closest to vertical screen center
  useEffect(() => {
    if (filtered.length === 0) return;

    let rafId = 0;
    const updateCentered = () => {
      rafId = 0;
      if (window.innerWidth >= 768) {
        setMobileCenteredId(null);
        return;
      }
      const midY = window.innerHeight * 0.5;
      let bestId: string | null = null;
      let bestDist = Infinity;

      for (const item of filtered) {
        const el = cardRefs.current.get(item.id);
        if (!el) continue;
        const rect = el.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight) continue;
        const cardMid = rect.top + rect.height / 2;
        const dist = Math.abs(cardMid - midY);
        if (dist < bestDist) {
          bestDist = dist;
          bestId = item.id;
        }
      }
      if (bestId) {
        setMobileCenteredId(bestId);
      }
    };

    const onScrollOrResize = () => {
      if (!rafId) rafId = requestAnimationFrame(updateCentered);
    };

    updateCentered();
    window.addEventListener("scroll", onScrollOrResize, { passive: true });
    window.addEventListener("resize", onScrollOrResize, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScrollOrResize);
      window.removeEventListener("resize", onScrollOrResize);
    };
  }, [filtered]);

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
      {/* Simple Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
        <div className="flex flex-wrap items-center gap-2">
          {CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setCategory(cat);
                  setActiveIndex(null);
                }}
                className={cn(
                  "min-h-[42px] cursor-pointer rounded px-4 py-2 font-mono text-xs font-semibold uppercase tracking-wider transition-colors",
                  active
                    ? "bg-accent text-on-accent"
                    : "glass-metal-subtle text-titanium hover:text-soft-white"
                )}
              >
                {cat === "all" ? "All Photos" : cat}
              </button>
            );
          })}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-metal flex flex-col items-center gap-3 rounded-lg p-12 text-center">
          <ImageOff className="h-9 w-9 text-text-muted" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-soft-white">
            No photos in this category
          </h2>
          <p className="text-sm text-titanium">
            Choose All Photos to view every picture from the workshop.
          </p>
        </div>
      ) : (
        /* Blueprint X-Ray Grid + Active Scanner Sweep Reveal */
        <div className="grid grid-cols-1 gap-5 md:grid-cols-12">
          {filtered.map((item, idx) => {
            const isWide = idx % 5 === 0 || idx % 5 === 3;
            const isScanned = reduceEffects || hoveredId === item.id || mobileCenteredId === item.id;

            return (
              <button
                key={item.id}
                ref={(el) => {
                  if (el) cardRefs.current.set(item.id, el);
                  else cardRefs.current.delete(item.id);
                }}
                type="button"
                data-cursor="crosshair"
                onMouseEnter={() => setHoveredId(item.id)}
                onMouseLeave={() => setHoveredId(null)}
                onFocus={() => setHoveredId(item.id)}
                onBlur={() => setHoveredId(null)}
                onClick={() => {
                  setActiveIndex(idx);
                }}
                className={cn(
                  "glass-metal group relative cursor-pointer overflow-hidden rounded-lg border text-left transition-colors duration-300",
                  isWide ? "md:col-span-7" : "md:col-span-5",
                  isScanned
                    ? "border-[#E0652F]/75 shadow-[0_18px_42px_-16px_rgba(224,101,47,0.34)]"
                    : "border-border dark:border-[rgba(243,241,234,0.14)]"
                )}
              >
                <div className="relative h-72 w-full overflow-hidden bg-surface-secondary dark:bg-[#0A0E0D] sm:h-80">
                  {/* Base Layer: Crisp Blueprint / Orange-Tinted Duotone with Technical Grid (NEVER blurred, NEVER dimmed) */}
                  <div aria-hidden="true" className="absolute inset-0">
                    <CinematicImage
                      src={item.thumbnail_url || item.media_url}
                      alt=""
                      fill
                      sizes="(max-width: 768px) 100vw, 55vw"
                      className="object-cover grayscale contrast-[1.22] brightness-95"
                    />
                    <div
                      className="absolute inset-0 mix-blend-color"
                      style={{ backgroundColor: "rgba(232, 103, 42, 0.55)" }}
                    />
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundColor: "rgba(232, 103, 42, 0.14)",
                        backgroundImage:
                          "linear-gradient(to right, rgba(255, 138, 76, 0.18) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 138, 76, 0.18) 1px, transparent 1px)",
                        backgroundSize: "24px 24px",
                      }}
                    />
                  </div>

                  {/* Active Scanner Layer: Full-Color Image Revealed by Clip-Path Sweep */}
                  <div
                    className="absolute inset-0 transition-[clip-path] duration-[650ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-[clip-path]"
                    style={{
                      clipPath: isScanned ? "inset(0 0 0% 0)" : "inset(0 0 100% 0)",
                    }}
                  >
                    <CinematicImage
                      src={item.thumbnail_url || item.media_url}
                      alt={item.title}
                      fill
                      sizes="(max-width: 768px) 100vw, 55vw"
                      className="object-cover"
                    />
                  </div>

                  {/* Sweeping Scanner Beam */}
                  {!reduceEffects && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[3px] transition-[transform,opacity] duration-[650ms] ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{
                        background:
                          "linear-gradient(90deg, transparent 0%, #E8672A 20%, #B6F23A 50%, #FF8A4C 80%, transparent 100%)",
                        boxShadow: "0 0 16px rgba(255, 138, 76, 0.9)",
                        opacity: isScanned ? 0 : 0.85,
                        transform: isScanned ? "translateY(320px)" : "translateY(-8px)",
                      }}
                    />
                  )}

                  {/* Active Corner Brackets */}
                  <div
                    aria-hidden="true"
                    className={cn(
                      "pointer-events-none absolute inset-2.5 z-10 transition-opacity duration-300",
                      isScanned ? "opacity-100" : "opacity-0"
                    )}
                  >
                    <span className="absolute top-0 left-0 h-3.5 w-3.5 border-t-2 border-l-2 border-[#E0652F] dark:border-[#FF8A4C]" />
                    <span className="absolute top-0 right-0 h-3.5 w-3.5 border-t-2 border-r-2 border-[#E0652F] dark:border-[#FF8A4C]" />
                    <span className="absolute bottom-0 left-0 h-3.5 w-3.5 border-b-2 border-l-2 border-[#E0652F] dark:border-[#FF8A4C]" />
                    <span className="absolute right-0 bottom-0 h-3.5 w-3.5 border-r-2 border-b-2 border-[#E0652F] dark:border-[#FF8A4C]" />
                  </div>

                  {/* Bottom Text Contrast Scrim Only */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-36 bg-gradient-to-t from-[#FBF9F4]/96 via-[#FBF9F4]/78 to-transparent dark:from-[#07090B]/95 dark:via-[#07090B]/65"
                  />

                  <div className="absolute top-3.5 left-3.5 z-20 flex items-center gap-2">
                    <Badge variant="secondary">{item.category}</Badge>
                  </div>

                  {item.media_type === "video" && (
                    <span className="absolute top-3.5 right-3.5 z-20 inline-flex h-9 w-9 items-center justify-center rounded border border-accent bg-surface/92 text-accent-text dark:bg-obsidian/90 dark:text-accent">
                      <Play className="h-4 w-4" aria-hidden="true" />
                    </span>
                  )}

                  <div className="absolute right-5 bottom-4 left-5 z-20">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary">
                      {item.captured_label}
                    </span>
                    <h2 className="mt-0.5 font-display text-xl font-bold text-soft-white">
                      {item.title}
                    </h2>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-text-secondary dark:text-[#E6E9E6]">
                      {item.caption}
                    </p>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Lightbox */}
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
                className="fixed inset-0 z-50 flex items-center justify-center bg-[#121513]/88 p-4 backdrop-blur-md sm:p-8 dark:bg-obsidian/95"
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
                  <div className="flex items-center justify-between border-b border-border bg-surface px-5 py-3.5 dark:bg-obsidian/90">
                    <div className="flex items-center gap-2.5">
                      <Badge variant="secondary">{activeItem.category}</Badge>
                      <span className="font-mono text-xs text-titanium tabular-nums">
                        Photo {activeIndex + 1} of {filtered.length}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveIndex(null)}
                      aria-label="Close photo"
                      className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded border border-border bg-surface-secondary text-soft-white hover:border-accent"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="relative h-[58vh] w-full border-y border-border bg-surface-secondary dark:border-y-8 dark:border-obsidian dark:bg-[#060908]">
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
                          aria-label="Previous photo"
                          className="glass-metal-subtle absolute top-1/2 left-3 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-soft-white hover:border-accent"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveIndex((activeIndex + 1) % filtered.length)}
                          aria-label="Next photo"
                          className="glass-metal-subtle absolute top-1/2 right-3 inline-flex h-11 w-11 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-soft-white hover:border-accent"
                        >
                          <ChevronRight className="h-5 w-5" />
                        </button>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-surface p-5 dark:bg-obsidian/90">
                    <div>
                      <h3 className="font-display text-lg font-bold text-soft-white">
                        {activeItem.title}
                      </h3>
                      <p className="mt-1 text-sm text-titanium">{activeItem.caption}</p>
                    </div>
                    <span className="font-mono text-xs text-titanium">
                      Swipe or press arrow keys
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
