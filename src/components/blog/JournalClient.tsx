"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bell, BookOpen } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Badge } from "@/components/ui/Badge";
import { playUiTickSound } from "@/lib/audio/forge-audio";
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
  const { soundEnabled } = useCinematic();
  const [category, setCategory] = useState("all");

  const filtered = useMemo(() => {
    if (category === "all") return posts;
    return posts.filter((p) => p.category === category);
  }, [posts, category]);

  const featured = filtered.find((p) => p.featured) ?? filtered[0] ?? null;
  const rest = filtered.filter((p) => p.id !== featured?.id);

  return (
    <div className="flex flex-col gap-12">
      {/* Live Studio Bulletins Strip */}
      {announcements.length > 0 && (
        <div className="glass-metal hud-corners rounded-lg p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
              <span className="font-mono text-xs font-semibold uppercase tracking-widest text-accent-secondary">
                LIVE STUDIO BULLETINS
              </span>
            </div>
            <Link
              href="/announcements"
              className="font-mono text-xs text-accent hover:underline"
            >
              VIEW ALL NOTICES →
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
            {announcements.slice(0, 3).map((ann) => (
              <Link
                key={ann.id}
                href="/announcements"
                className="glass-metal-subtle rounded p-4 transition-colors hover:border-accent-secondary"
              >
                <div className="flex items-center justify-between gap-2">
                  <Badge variant={ann.priority === "high" ? "accent" : "secondary"}>
                    {ann.category}
                  </Badge>
                  <span className="font-mono text-[10px] text-text-muted">
                    {ann.published_label}
                  </span>
                </div>
                <h2 className="mt-2 font-display text-base font-bold text-soft-white">
                  {ann.title}
                </h2>
                <p className="mt-1 line-clamp-2 text-xs text-titanium">{ann.summary}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Category Filter */}
      <div className="flex flex-wrap items-center gap-2 border-b border-border pb-6">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              if (soundEnabled) playUiTickSound();
              setCategory(cat);
            }}
            className={cn(
              "rounded px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer",
              category === cat
                ? "bg-accent text-obsidian"
                : "glass-metal-subtle text-titanium hover:text-soft-white"
            )}
          >
            {cat === "all" ? "ALL LOGS" : cat}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="glass-metal flex flex-col items-center gap-3 rounded-lg p-12 text-center">
          <BookOpen className="h-8 w-8 text-text-muted" aria-hidden="true" />
          <p className="font-display text-lg font-bold text-soft-white">
            No logbook entries in this category yet.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          {featured && (
            <Link href={`/journal/${featured.slug}`} data-cursor="VIEW" className="group block">
              <TiltCard className="grid grid-cols-1 lg:grid-cols-12" maxTilt={3}>
                <div className="relative min-h-[280px] overflow-hidden lg:col-span-6 lg:min-h-[390px]">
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
                      <Badge variant="highlight">FEATURED LOG</Badge>
                      <Badge variant="secondary">{featured.category}</Badge>
                      <span className="font-mono text-xs text-text-muted">
                        {featured.reading_time_minutes} MIN READ
                      </span>
                    </div>
                    <h2 className="font-display text-2xl font-bold tracking-tight text-soft-white transition-colors group-hover:text-accent sm:text-4xl">
                      {featured.title}
                    </h2>
                    <p className="text-sm leading-relaxed text-titanium sm:text-base">
                      {featured.excerpt}
                    </p>
                  </div>
                  <div className="flex items-center justify-between border-t border-border pt-4">
                    <span className="font-mono text-xs text-titanium">
                      {featured.author_name} · {formatDateShort(featured.published_at)}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-xs font-bold text-accent-secondary">
                      READ LOG <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </TiltCard>
            </Link>
          )}

          {rest.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((post, idx) => (
                <Link
                  key={post.id}
                  href={`/journal/${post.slug}`}
                  data-cursor="VIEW"
                  className="group"
                >
                  <TiltCard className="flex h-full flex-col justify-between" maxTilt={4.5}>
                    <div>
                      <div className="relative h-52 overflow-hidden">
                        <CinematicImage
                          src={post.cover_image}
                          alt={post.title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-[1.05]"
                        />
                        <div className="absolute top-3 left-3">
                          <Badge variant="neutral">LOG {"//"} {String(idx + 2).padStart(2, "0")}</Badge>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2 p-5">
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="secondary">{post.category}</Badge>
                          <span className="font-mono text-[11px] text-text-muted">
                            {post.reading_time_minutes} MIN READ
                          </span>
                        </div>
                        <h3 className="font-display text-xl font-bold text-soft-white transition-colors group-hover:text-accent">
                          {post.title}
                        </h3>
                        <p className="text-xs leading-relaxed text-titanium">{post.excerpt}</p>
                      </div>
                    </div>
                    <div className="border-t border-border px-5 py-3.5 font-mono text-[11px] text-text-muted">
                      {post.author_name} · {formatDateShort(post.published_at)}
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
