import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DraftPreviewBanner } from "@/components/site/DraftPreviewBanner";
import { canPreviewDrafts } from "@/lib/auth/draft-preview";
import { ArrowLeft, ExternalLink, GitBranch } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { LineMaskReveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { getProjectBySlug } from "@/lib/data/repository";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const project = await getProjectBySlug((await params).slug);
  if (!project) return { title: "Project", robots: { index: false } };
  return {
    title: project.title,
    description: project.tagline,
    openGraph: {
      title: project.title,
      description: project.tagline,
      images: [project.cover_image],
    },
  };
}

export default async function ProjectDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project =
    (await getProjectBySlug(slug)) ??
    ((await canPreviewDrafts("projects")) ? await getProjectBySlug(slug, true) : null);
  if (!project) notFound();

  const photos = project.gallery_images ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <SiteHeader />
      {!project.is_published && <DraftPreviewBanner />}

      <main id="main-content" tabIndex={-1} className="flex-1">
        {/* Cinema Title Header */}
        <section className="atelier-grid relative overflow-hidden border-b border-border bg-surface-secondary/80 py-12 lg:py-16">
          <div className="relative z-10 mx-auto flex max-w-[1360px] flex-col gap-6 px-[clamp(16px,4vw,48px)]">
            <Link
              href="/projects"
              className="inline-flex w-fit items-center gap-1.5 font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACK TO PROJECTS</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="secondary">{project.category}</Badge>
              <Badge variant="highlight">{project.status}</Badge>
              <span className="font-mono text-xs tracking-wider text-titanium">
                Student Project
              </span>
            </div>

            <LineMaskReveal>
              <h1 className="max-w-4xl font-display text-4xl font-bold leading-[0.98] tracking-tight text-soft-white sm:text-5xl lg:text-[58px]">
                {project.title}
              </h1>
            </LineMaskReveal>
            <p className="max-w-3xl text-base leading-relaxed text-titanium sm:text-lg">
              {project.tagline}
            </p>
          </div>
        </section>

        {/* Hero Frame & Production Credits */}
        <section className="py-12 lg:py-16">
          <div className="mx-auto grid max-w-[1360px] grid-cols-1 gap-10 px-[clamp(16px,4vw,48px)] lg:grid-cols-12">
            <div className="flex flex-col gap-8 lg:col-span-8">
              <div
                data-sensor="scan"
                className="glass-metal hud-corners relative h-72 overflow-hidden rounded-lg sm:h-[470px]"
              >
                <CinematicImage
                  src={project.cover_image}
                  alt={project.title}
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 66vw"
                  className="object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface/75 via-transparent to-transparent" />
              </div>

              <div>
                <span className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                  About This Project
                </span>
                <p className="mt-3 text-base leading-relaxed whitespace-pre-line text-titanium">
                  {project.description}
                </p>
              </div>

              {project.build_notes && (
                <div className="glass-metal rounded-lg border-accent/35 p-6 text-soft-white shadow-xl">
                  <span className="font-mono text-xs font-bold uppercase tracking-widest text-accent-text">
                    BUILD NOTES &amp; LESSONS LEARNED
                  </span>
                  <p className="mt-2 text-sm leading-relaxed text-titanium [text-wrap:pretty]">
                    {project.build_notes}
                  </p>
                </div>
              )}

              {photos.length > 0 && (
                <div className="flex flex-col gap-3">
                  <span className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                    Project Photos
                  </span>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {photos.map((img, i) => (
                      <div
                        key={img + i}
                        data-sensor="scan"
                        className="glass-metal relative h-56 overflow-hidden rounded"
                      >
                        <CinematicImage
                          src={img}
                          alt={`${project.title} documentation frame ${i + 1}`}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover"
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Film Credits Sidebar */}
            <aside className="flex flex-col gap-6 lg:col-span-4">
              <div className="glass-metal hud-corners rounded-lg p-6">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  PROJECT TEAM
                </span>
                <ul className="mt-3 space-y-2 text-sm text-soft-white">
                  {project.contributors.map((c, idx) => (
                    <li
                      key={c}
                      className="glass-metal-subtle flex items-center justify-between rounded px-3 py-2 font-mono text-xs"
                    >
                      <span>{c}</span>
                      <span className="text-[10px] text-text-muted">
                        #{String(idx + 1).padStart(2, "0")}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="glass-metal hud-corners rounded-lg p-6">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  TOOLS &amp; TECHNOLOGY
                </span>
                <div className="mt-3 flex flex-wrap gap-2">
                  {project.technologies.map((tech) => (
                    <Badge key={tech} variant="neutral">
                      {tech}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="glass-metal hud-corners rounded-lg p-6">
                <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                  SOURCE &amp; DOCUMENTATION
                </span>
                <div className="mt-3 flex flex-col gap-2.5">
                  {project.repo_url ? (
                    <ButtonLink href={project.repo_url} external variant="secondary" size="sm">
                      <GitBranch className="h-4 w-4" aria-hidden="true" />
                      <span>Source Repository</span>
                    </ButtonLink>
                  ) : (
                    <span className="glass-metal-subtle rounded px-3 py-2 font-mono text-xs text-text-muted">
                      Source is not public yet
                    </span>
                  )}

                  {project.demo_url ? (
                    <ButtonLink href={project.demo_url} external variant="primary" size="sm">
                      <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      <span>Live Demo</span>
                    </ButtonLink>
                  ) : null}
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
