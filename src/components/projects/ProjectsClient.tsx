"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { UnderlineTabs } from "@/components/ui/UnderlineTabs";
import type { ClubProject } from "@/lib/types/domain";

const TABS = [
  { id: "all", label: "All Projects" },
  { id: "Robotics & Hardware", label: "Robotics & Hardware" },
  { id: "IoT & Embedded", label: "IoT & Embedded" },
  { id: "Creative Tech", label: "Creative Tech" },
  { id: "Software Systems", label: "Software Systems" },
];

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
          <div className="grid grid-cols-1 gap-gutter-lg md:grid-cols-2 lg:grid-cols-3">
            {filtered.map((project, index) => (
              <article
                key={project.id}
                className="reveal flex flex-col overflow-hidden rounded-md border border-soft-border bg-clean-off-white"
              >
                <div className="aspect-[4/3] border-b border-soft-border">
                  <CinematicImage
                    src={project.cover_image}
                    alt=""
                    fill
                    priority={index === 0}
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 370px"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-1 flex-col gap-gutter-sm p-gutter-lg">
                  <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                    <span className="font-mono text-mono-sm uppercase text-secondary">
                      {project.category}
                    </span>
                    <Badge>{project.status}</Badge>
                  </div>
                  <h2 className="font-headline text-headline-sm text-on-surface">
                    <Link href={`/projects/${project.slug}`} className="hover:text-secondary">
                      {project.title}
                    </Link>
                  </h2>
                  <p className="text-pretty font-body text-body-md text-on-surface-variant">
                    {project.tagline}
                  </p>
                  <p className="mt-auto border-t border-soft-border pt-gutter-sm font-body text-body-sm text-outline">
                    {project.technologies.slice(0, 4).join(", ")}
                  </p>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
