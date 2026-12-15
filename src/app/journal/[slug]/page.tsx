import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { LineMaskReveal } from "@/components/motion/Reveal";
import { Badge } from "@/components/ui/Badge";
import { getPublishedBlogPostBySlug, getPublishedBlogPosts } from "@/lib/data/repository";
import { formatDateShort } from "@/lib/utilities/cn";

export const dynamic = "force-dynamic";

export default async function JournalArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [post, allPosts] = await Promise.all([
    getPublishedBlogPostBySlug(slug),
    getPublishedBlogPosts(),
  ]);
  if (!post) notFound();

  const related = allPosts.filter((p) => p.id !== post.id).slice(0, 2);
  const blocks = post.content.split(/\n\n+/);
  const firstParagraphIndex = blocks.findIndex((b) => !b.startsWith("### "));

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <ReadingProgress />
      <SiteHeader />

      <main className="flex-1">
        <article className="py-10 lg:py-16">
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 sm:px-6">
            <Link
              href="/journal"
              className="inline-flex w-fit items-center gap-1.5 font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACK TO ENGINEERING LOGBOOK</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="secondary">{post.category}</Badge>
              <span className="font-mono text-xs text-text-muted">
                {post.reading_time_minutes} MIN READ · {formatDateShort(post.published_at)}
              </span>
            </div>

            <LineMaskReveal>
              <h1 className="font-display text-3xl font-bold leading-[1.04] tracking-tight text-soft-white sm:text-5xl">
                {post.title}
              </h1>
            </LineMaskReveal>

            {/* Editorial Pull-Quote Lead */}
            <blockquote className="border-l-2 border-accent pl-4 text-lg leading-relaxed text-titanium italic">
              {post.excerpt}
            </blockquote>

            <div className="border-y border-border py-3 font-mono text-xs text-titanium">
              {post.author_name} — {post.author_role}
            </div>

            <div className="glass-metal hud-corners relative h-64 overflow-hidden rounded-lg sm:h-[420px]">
              <CinematicImage
                src={post.cover_image}
                alt={post.title}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-cover"
              />
            </div>

            <div className="mt-2 flex flex-col gap-6 text-base leading-relaxed text-soft-white">
              {blocks.map((block, i) => {
                if (block.startsWith("### ")) {
                  return (
                    <h2
                      key={i}
                      className="mt-4 font-display text-2xl font-bold tracking-tight text-soft-white"
                    >
                      {block.replace(/^###\s+/, "")}
                    </h2>
                  );
                }

                const isFirstParagraph = i === firstParagraphIndex;

                return (
                  <p
                    key={i}
                    className={
                      isFirstParagraph
                        ? "text-titanium first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-6xl first-letter:font-bold first-letter:leading-[0.82] first-letter:text-accent"
                        : "text-titanium"
                    }
                  >
                    {block}
                  </p>
                );
              })}
            </div>
          </div>
        </article>

        {related.length > 0 && (
          <section className="border-t border-border bg-surface-secondary/70 py-12">
            <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 sm:px-6">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                MORE FROM THE LOGBOOK
              </span>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/journal/${item.slug}`}
                    className="glass-metal-subtle rounded-lg p-5 transition-colors hover:border-accent"
                  >
                    <span className="font-mono text-[11px] text-accent-secondary">
                      {item.category} · {item.reading_time_minutes} MIN
                    </span>
                    <h3 className="mt-1 font-display text-lg font-bold text-soft-white">
                      {item.title}
                    </h3>
                  </Link>
                ))}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
