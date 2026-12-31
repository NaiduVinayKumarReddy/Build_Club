"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { ClubProject } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";

const TABS = [
  { id: "all", label: "All Projects" },
  { id: "Robotics & Hardware", label: "Robotics & Hardware" },
  { id: "IoT & Embedded", label: "IoT & Embedded" },
  { id: "Creative Tech", label: "Creative Tech" },
  { id: "Software Systems", label: "Software Systems" },
];

type Span = 4 | 5 | 6 | 7 | 8 | 12;

const SPAN_CLASSES: Record<Span, string> = {
  4: "lg:col-span-4",
  5: "lg:col-span-5",
  6: "lg:col-span-6",
  7: "lg:col-span-7",
  8: "lg:col-span-8",
  12: "md:col-span-2 lg:col-span-12",
};

/** Rows of two and three take turns. The last row always fills up, whatever the filter leaves. */
function projectSpan(index: number, total: number): Span {
  const pattern: Span[] = [7, 5, 4, 4, 4, 5, 7, 4, 4, 4];
  const row = [
    [0, 2],
    [2, 5],
    [5, 7],
    [7, 10],
  ].find(([start, end]) => index % 10 >= start && index % 10 < end)!;
  const start = index - (index % 10) + row[0];
  const inRow = Math.min(total - start, row[1] - row[0]);
  if (inRow === 1) return 12;
  if (inRow === 2 && row[1] - row[0] === 3) return 6;
  return pattern[index % 10];
}

export function ProjectsClient({ projects }: { projects: ClubProject[] }) {
  const [category, setCategory] = useState("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return projects.filter(
      (p) =>
        (category === "all" || p.category === category) &&
        (!q || [p.title, p.tagline, ...p.technologies].some((t) => t.toLowerCase().includes(q)))
    );
  }, [projects, category, query]);

  return (
    <>
      <div className="mb-gutter-xl flex flex-col justify-between gap-gutter-lg border-b border-soft-border pb-gutter-md lg:flex-row lg:items-end">
        <UnderlineTabs
          tabs={TABS}
          active={category}
          onChange={setCategory}
          label="Project categories"
          panelId="panel-projects"
        />
        <label className="relative flex min-w-[240px] items-center">
          <span className="sr-only">Search projects</span>
          <Icon
            name="search"
            size={18}
            className="pointer-events-none absolute left-gutter-md text-outline"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search projects..."
            className={`${inputBaseClass.replace("px-gutter-md", "pr-gutter-md")} pl-10`}
          />
        </label>
      </div>

      <div id="panel-projects" role="tabpanel" aria-label="Projects">
        {filtered.length === 0 ? (
          <div className="flex flex-col items-start gap-gutter-md py-gutter-lg">
            <p className="font-body text-body-md text-on-surface-variant">
              {projects.length === 0
                ? "Student projects will be listed here once they are published."
                : "No projects match these filters."}
            </p>
            {projects.length > 0 && (
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  setCategory("all");
                  setQuery("");
                }}
              >
                Reset Filters
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-x-gutter-lg gap-y-section-sm md:grid-cols-2 lg:grid-cols-12 lg:gap-y-section-md">
            {filtered.map((project, index) => {
              const span = projectSpan(index, filtered.length);
              return (
                <article
                  key={project.id}
                  className={cn("group relative flex flex-col gap-gutter-md", SPAN_CLASSES[span])}
                >
                  <div
                    className={cn(
                      "reveal aspect-[4/3] overflow-hidden",
                      span === 12 && "lg:aspect-[21/9]",
                      (span === 7 || span === 5) && "lg:aspect-auto lg:h-[clamp(360px,34vw,640px)]",
                    )}
                  >
                    <CinematicImage
                      src={project.cover_image}
                      alt=""
                      fill
                      priority={index === 0}
                      sizes={`(max-width: 768px) 100vw, (max-width: 1024px) 50vw, ${Math.round((span / 12) * 100)}vw`}
                      className="object-cover transition-transform duration-700 ease-glide group-hover:scale-[1.03]"
                    />
                  </div>
                  <div className="flex flex-col gap-gutter-xs">
                    <h2
                      className={cn(
                        "font-headline text-on-surface transition-colors duration-state-change group-hover:text-secondary",
                        span > 4 ? "text-headline-md" : "text-headline-sm",
                      )}
                    >
                      <Link
                        href={`/projects/${project.slug}`}
                        className="after:absolute after:inset-0"
                      >
                        {project.title}
                      </Link>
                    </h2>
                    <p className="max-w-[56ch] text-pretty font-body text-body-md text-on-surface-variant">
                      {project.tagline}
                    </p>
                    <p className="pt-gutter-xs font-mono text-mono-md text-secondary">
                      {[project.status, ...project.technologies.slice(0, 3)].join(" / ")}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
