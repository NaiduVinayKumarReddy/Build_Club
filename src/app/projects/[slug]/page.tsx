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
import { ButtonLink } from "@/components/ui/Button";
import { cn } from "@/lib/utilities/cn";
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
    alternates: { canonical: `/projects/${project.slug}` },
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
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />
      {!project.is_published && <DraftPreviewBanner />}

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <header className="on-dark bg-blueprint text-on-blueprint">
          <div className="page-container flex flex-col gap-gutter-lg pt-gutter-xl pb-section-sm md:pb-section-md">
            <Link
              href="/projects"
              className="inline-flex min-h-[32px] w-fit items-center gap-gutter-xs font-label text-label-lg text-on-blueprint-variant transition-colors duration-state-change hover:text-on-blueprint"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Back to projects</span>
            </Link>
            <div className="grid grid-cols-1 items-end gap-gutter-lg lg:grid-cols-12">
              <h1 className="poster text-balance font-display text-display-lg-mobile md:text-display-lg lg:col-span-8">
                {project.title}
              </h1>
              <p className="max-w-[46ch] text-pretty font-body text-body-lg lg:col-span-4">
                {project.tagline}
              </p>
            </div>
          </div>
        </header>
        {/* The photo straddles the header and the page */}
        <div className="bg-[linear-gradient(to_bottom,var(--color-blueprint)_40%,transparent_40%)]">
          <div className="page-container">
            <div className="aspect-[4/3] overflow-hidden md:aspect-[2/1]">
              <CinematicImage
                src={project.cover_image}
                alt={project.title}
                fill
                priority
                sizes="100vw"
                className="object-cover"
              />
            </div>
          </div>
        </div>

        <div className="page-container grid grid-cols-1 gap-section-sm py-section-sm md:py-section-md lg:grid-cols-12">
          <div className="flex flex-col gap-section-sm lg:col-span-7">
            <section>
              <h2 className="font-headline text-headline-lg-mobile text-on-surface md:text-headline-lg">
                About this project
              </h2>
              <p className="mt-gutter-md max-w-[68ch] whitespace-pre-line text-pretty font-body text-body-lg text-on-surface-variant">
                {project.description}
              </p>
            </section>
            {project.build_notes && (
              <section className="border-l-4 border-signal pl-gutter-lg">
                <h2 className="font-headline text-headline-md text-on-surface">What we learned</h2>
                <p className="mt-gutter-sm max-w-[64ch] whitespace-pre-line text-pretty font-body text-body-lg text-on-surface-variant">
                  {project.build_notes}
                </p>
              </section>
            )}
          </div>

          <aside aria-label="Project facts" className="lg:col-span-4 lg:col-start-9">
            <dl className="border-t-4 border-primary">
              {(
                [
                  ["Status", project.status],
                  ["Type", project.category],
                  [
                    "Built by",
                    project.contributors.length > 0 && (
                      <ul>
                        {project.contributors.map((name) => (
                          <li key={name}>{name}</li>
                        ))}
                      </ul>
                    ),
                  ],
                  ["Tools and technology", project.technologies.join(", ")],
                ] as Array<[string, React.ReactNode]>
              )
                .filter(([, value]) => value)
                .map(([label, value]) => (
                  <div key={label} className="border-b border-border-strong py-gutter-md">
                    <dt className="font-body text-body-sm text-on-surface-variant">{label}</dt>
                    <dd className="mt-gutter-xs break-words font-body text-body-lg text-on-surface">
                      {value}
                    </dd>
                  </div>
                ))}
            </dl>
            <div className="mt-gutter-lg flex flex-wrap items-center gap-gutter-sm">
              {project.demo_url && (
                <ButtonLink href={project.demo_url} external>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                  Live demo
                </ButtonLink>
              )}
              {project.repo_url ? (
                <ButtonLink href={project.repo_url} external variant="secondary">
                  <GitBranch className="h-4 w-4" aria-hidden="true" />
                  Source code
                </ButtonLink>
              ) : (
                <p className="font-body text-body-sm text-on-surface-variant">
                  The source code is not public yet.
                </p>
              )}
            </div>
          </aside>
        </div>

        {photos.length > 0 && (
          <section className="page-container pb-section-sm md:pb-section-md">
            <h2 className="sr-only">Project photos</h2>
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2 md:gap-gutter-lg">
              {photos.map((img, i) => (
                <div
                  key={img + i}
                  className={cn(
                    "reveal aspect-[4/3] overflow-hidden",
                    photos.length % 2 === 1 && i === 0 && "sm:col-span-2 sm:aspect-[2/1]",
                  )}
                >
                  <CinematicImage
                    src={img}
                    alt={`${project.title}, photo ${i + 1}`}
                    fill
                    sizes="(max-width: 640px) 100vw, 50vw"
                    className="object-cover"
                  />
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
