"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FolderGit2, Search } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { Badge } from "@/components/ui/Badge";
import { playUiTickSound } from "@/lib/audio/forge-audio";
import type { ClubProject } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

const CATEGORIES = [
  "all",
  "Robotics & Hardware",
  "IoT & Embedded",
  "Creative Tech",
  "Software Systems",
];

export function ProjectsClient({ projects }: { projects: ClubProject[] }) {
  const { soundEnabled } = useCinematic();
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter((p) => {
      if (category !== "all" && p.category !== category) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.tagline.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [projects, category, query]);

  const flagship = filtered[0] ?? null;
  const rest = filtered.slice(1);

  return (
    <div className="flex flex-col gap-10">
      {/* Filter Toolbar */}
      <div className="glass-metal flex flex-col gap-4 rounded-lg p-4 lg:flex-row lg:items-center lg:justify-between">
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
                }}
                className={cn(
                  "rounded px-3.5 py-2 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors cursor-pointer",
                  active
                    ? "bg-accent text-obsidian"
                    : "border border-border bg-surface-secondary text-titanium hover:text-soft-white"
                )}
              >
                {cat === "all" ? "ALL BUILDS" : cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter by stack or rig..."
            aria-label="Search projects"
            className="w-full rounded border border-border bg-surface-secondary py-2 pr-3 pl-9 font-mono text-xs text-soft-white placeholder:text-text-muted focus:border-accent-secondary focus:outline-none"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="glass-metal flex flex-col items-center gap-3 rounded-lg p-12 text-center">
          <FolderGit2 className="h-9 w-9 text-text-muted" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-soft-white">
            No matching builds in archive
          </h2>
          <p className="text-sm text-titanium">
            Reset category or search filters to view all student prototypes.
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-10">
          {/* Feature Film Poster — Flagship Project */}
          {flagship && (
            <TiltCard className="group grid grid-cols-1 lg:grid-cols-12" maxTilt={3.5}>
              <Link
                href={`/projects/${flagship.slug}`}
                data-cursor="VIEW"
                className="relative min-h-[300px] overflow-hidden lg:col-span-7 lg:min-h-[440px]"
              >
                <CinematicImage
                  src={flagship.cover_image}
                  alt={flagship.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 58vw"
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />
                <div className="absolute top-4 left-4 flex gap-2">
                  <Badge variant="accent">PRJ {"//"} 01 · FEATURE</Badge>
                  <Badge variant="highlight">{flagship.status}</Badge>
                </div>
                <div className="absolute bottom-4 left-4 hidden font-mono text-[10px] tracking-widest text-titanium/90 sm:block">
                  ATELIER ARCHIVE // BUILD LOG VERIFIED
                </div>
              </Link>

              <div className="flex flex-col justify-between gap-6 p-6 sm:p-10 lg:col-span-5">
                <div className="flex flex-col gap-3">
                  <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                    {flagship.category}
                  </span>
                  <Link href={`/projects/${flagship.slug}`}>
                    <h2 className="font-display text-3xl font-bold tracking-tight text-soft-white transition-colors group-hover:text-accent sm:text-4xl">
                      {flagship.title}
                    </h2>
                  </Link>
                  <p className="text-sm leading-relaxed text-titanium">{flagship.tagline}</p>

                  <div className="glass-metal-subtle mt-2 rounded p-3.5">
                    <span className="block font-mono text-[10px] uppercase text-text-muted">
                      TECHNICAL STACK
                    </span>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {flagship.technologies.map((tech) => (
                        <Badge key={tech} variant="neutral">
                          {tech}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between border-t border-border pt-4">
                  <span className="font-mono text-[11px] text-titanium">
                    {flagship.contributors.join(", ")}
                  </span>
                  <Link
                    href={`/projects/${flagship.slug}`}
                    className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-accent-secondary hover:text-accent"
                  >
                    <span>READ BUILD LOG</span>
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </TiltCard>
          )}

          {/* Movie Poster Tilt Cards */}
          {rest.length > 0 && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {rest.map((proj, index) => (
                <TiltCard
                  key={proj.id}
                  className="group flex flex-col justify-between"
                  maxTilt={5.5}
                >
                  <div>
                    <Link
                      href={`/projects/${proj.slug}`}
                      data-cursor="VIEW"
                      className="relative block h-60 overflow-hidden"
                    >
                      <CinematicImage
                        src={proj.cover_image}
                        alt={proj.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 33vw"
                        className="object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-obsidian via-obsidian/20 to-transparent" />
                      <div className="absolute top-3 left-3 flex gap-2">
                        <Badge variant="neutral">
                          PRJ {"//"} {String(index + 2).padStart(2, "0")}
                        </Badge>
                        <Badge variant="secondary">{proj.status}</Badge>
                      </div>
                    </Link>

                    <div className="flex flex-col gap-2.5 p-6">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-accent-secondary">
                        {proj.category}
                      </span>
                      <Link href={`/projects/${proj.slug}`}>
                        <h2 className="font-display text-xl font-bold text-soft-white transition-colors group-hover:text-accent">
                          {proj.title}
                        </h2>
                      </Link>
                      <p className="text-sm leading-relaxed text-titanium">{proj.tagline}</p>
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {proj.technologies.slice(0, 4).map((tech) => (
                          <Badge key={tech} variant="neutral">
                            {tech}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border px-6 py-4">
                    <span className="truncate font-mono text-[11px] text-text-muted">
                      {proj.contributors.join(", ")}
                    </span>
                    <Link
                      href={`/projects/${proj.slug}`}
                      className="shrink-0 font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
                    >
                      INSPECT →
                    </Link>
                  </div>
                </TiltCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
