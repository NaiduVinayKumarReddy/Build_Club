"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bell, BookOpen } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Badge } from "@/components/ui/Badge";
import type { Announcement, BlogPost } from "@/lib/types/domain";
import { cn, formatDateShort } from "@/lib/utilities/cn";

const CATEGORIES = ["all", "Hardware", "Engineering", "Studio Notes", "Community"];

export function JournalClient({
  posts,
  announcements,
}: {
  posts: BlogPost[];
  announcements: Announcement[];
}) {
  const { reduceEffects } = useCinematic();
  const [category, setCategory] = useState("all");
  const [bulletinIdx, setBulletinIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const filtered = useMemo(() => {
    if (category === "all") return posts;
    return posts.filter((p) => p.category === category);
  }, [posts, category]);

  const featured = filtered.find((p) => p.featured) ?? filtered[0] ?? null;
  const rest = filtered.filter((p) => p.id !== featured?.id);

  // Auto-advancing bulletin deck (pauses on hover or reduced motion)
  useEffect(() => {
    if (reduceEffects || paused || announcements.length <= 1) return;
    const id = window.setInterval(() => {
      setBulletinIdx((i) => (i + 1) % announcements.length);
    }, 5200);
    return () => window.clearInterval(id);
  }, [reduceEffects, paused, announcements.length]);

  const activeBulletin = announcements[bulletinIdx] ?? announcements[0] ?? null;

  return (
    <div className="flex flex-col gap-12">
      {/* Live Studio Bulletins Interactive Deck */}
      {announcements.length > 0 && activeBulletin && (
        <div
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          className="glass-metal relative overflow-hidden rounded-xl p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-secondary">
                LIVE STUDIO BULLETINS
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setBulletinIdx(
                      (bulletinIdx - 1 + announcements.length) % announcements.length
                    )
                  }
                  aria-label="Previous bulletin"
                  className="glass-metal-subtle rounded p-1.5 text-titanium hover:border-accent hover:text-soft-white cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setBulletinIdx((bulletinIdx + 1) % announcements.length)}
                  aria-label="Next bulletin"
                  className="glass-metal-subtle rounded p-1.5 text-titanium hover:border-accent hover:text-soft-white cursor-pointer"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <Link
                href="/announcements"
                className="font-mono text-xs text-accent hover:underline"
              >
                ALL BULLETINS →
              </Link>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Spotlight Active Bulletin */}
            <div className="lg:col-span-7">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeBulletin.id}
                  initial={reduceEffects ? false : { opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceEffects ? undefined : { opacity: 0, y: -10 }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                >
                  <TiltCard className="p-6" maxTilt={3}>
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant={activeBulletin.priority === "high" ? "accent" : "secondary"}>
                        {activeBulletin.category}
                      </Badge>
                      <span className="font-mono text-[11px] text-titanium">
                        {activeBulletin.published_label}
                      </span>
                    </div>
                    <h2 className="mt-3 font-display text-2xl font-bold text-soft-white">
                      {activeBulletin.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                      {activeBulletin.summary}
                    </p>
                  </TiltCard>
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Secondary Stacked Selector Pills */}
            <div className="flex flex-col gap-2.5 lg:col-span-5">
              {announcements.slice(0, 3).map((ann, idx) => {
                const isSelected = idx === bulletinIdx;
                return (
                  <button
                    key={ann.id}
                    type="button"
                    onClick={() => setBulletinIdx(idx)}
                    className={cn(
                      "rounded-lg border p-4 text-left transition-all cursor-pointer",
                      isSelected
                        ? "border-accent bg-surface-elevated"
                        : "glass-metal-subtle hover:border-border-strong"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase text-accent-secondary">
                        {ann.category}
                      </span>
                      <span className="font-mono text-[10px] text-text-muted">
                        {ann.published_label}
                      </span>
                    </div>
                    <p className="mt-1 font-display text-sm font-bold text-soft-white">
                      {ann.title}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tag Filter Chips */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategory(cat)}
            className={cn(
              "rounded px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer",
              category === cat
                ? "bg-accent text-obsidian"
                : "glass-metal-subtle text-titanium hover:text-soft-white"
            )}
          >
            {cat === "all" ? "ALL DISPATCHES" : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-metal flex flex-col items-center gap-3 rounded-lg p-12 text-center">
          <BookOpen className="h-8 w-8 text-text-muted" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-soft-white">
            No articles in this category yet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          {/* Featured Full-Width Article Card */}
          {featured && (
            <Link href={`/journal/${featured.slug}`} data-cursor="VIEW" className="group block">
              <TiltCard className="grid grid-cols-1 lg:grid-cols-12" maxTilt={3}>
                <div className="relative min-h-[280px] overflow-hidden lg:col-span-6 lg:min-h-[400px]">
                  <CinematicImage
                    src={featured.cover_image}
                    alt={featured.title}
                    fill
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-obsidian/70 via-transparent to-transparent" />
                </div>
                <div className="flex flex-col justify-between gap-4 p-6 sm:p-10 lg:col-span-6">
                  <div className="flex flex-col gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="highlight">FEATURED DISPATCH</Badge>
                      <Badge variant="secondary">{featured.category}</Badge>
                      <span className="font-mono text-xs text-text-muted">
                        {featured.reading_time_minutes} MIN READ
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white transition-colors group-hover:text-accent sm:text-4xl [text-wrap:balance]">
                      {featured.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-titanium sm:text-base [text-wrap:pretty]">
                      {featured.excerpt}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <span className="font-mono text-xs text-titanium">
                      {featured.author_role} · {formatDateShort(featured.published_at)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-accent-secondary">
                      READ ARTICLE <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </TiltCard>
            </Link>
          )}

          {/* Editorial Dispatch Grid */}
          {rest.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((post) => (
                <Link
                  key={post.id}
                  href={`/journal/${post.slug}`}
                  data-cursor="VIEW"
                  className="group"
                >
                  <TiltCard className="flex h-full flex-col justify-between" maxTilt={4.5}>
                    <div>
                      <div className="relative h-56 overflow-hidden">
                        <CinematicImage
                          src={post.cover_image}
                          alt={post.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-obsidian/65 via-transparent to-transparent" />
                      </div>
                      <div className="flex flex-col gap-2 p-6">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="secondary">{post.category}</Badge>
                          <span className="font-mono text-[11px] text-text-muted">
                            {post.reading_time_minutes} MIN READ
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-soft-white transition-colors group-hover:text-accent [text-wrap:balance]">
                          {post.title}
                        </h3>
                        <p className="text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                          {post.excerpt}
                        </p>
                      </div>
                    </div>
                    <div className="border-t border-border px-6 py-4 font-mono text-[11px] text-text-muted">
                      {post.author_role} · {formatDateShort(post.published_at)}
                    </div>
                  </TiltCard>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
