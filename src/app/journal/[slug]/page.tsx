import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { TiltCard } from "@/components/cinematic/TiltCard";
import { ReadingProgress } from "@/components/blog/ReadingProgress";
import { LineMaskReveal, Reveal } from "@/components/motion/Reveal";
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

  const currentIndex = allPosts.findIndex((p) => p.id === post.id);
  const prevPost = currentIndex > 0 ? allPosts[currentIndex - 1] : null;
  const nextPost =
    currentIndex >= 0 && currentIndex < allPosts.length - 1
      ? allPosts[currentIndex + 1]
      : null;

  const blocks = post.content.split(/\n\n+/);
  const firstParagraphIndex = blocks.findIndex((b) => !b.startsWith("### "));

  return (
    <div className="flex min-h-screen flex-col bg-obsidian text-soft-white">
      <ReadingProgress />
      <SiteHeader />

      <main className="flex-1">
        <article className="py-[clamp(40px,6vw,84px)]">
          <div className="mx-auto flex max-w-3xl flex-col gap-6 px-[clamp(16px,4vw,32px)]">
            <Link
              href="/journal"
              className="inline-flex w-fit items-center gap-1.5 font-mono text-xs font-semibold text-accent-secondary hover:text-accent"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>BACK TO ENGINEERING JOURNAL</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5">
              <Badge variant="secondary">{post.category}</Badge>
              <span className="font-mono text-xs text-text-muted">
                {post.reading_time_minutes} MIN READ · {formatDateShort(post.published_at)}
              </span>
            </div>

            <LineMaskReveal>
              <h1 className="font-display text-[clamp(32px,4.5vw,56px)] font-bold leading-[1.04] tracking-tight text-soft-white [text-wrap:balance]">
                {post.title}
              </h1>
            </LineMaskReveal>

            <Reveal>
              <blockquote className="border-l-2 border-accent pl-4 text-lg leading-relaxed text-titanium italic">
                {post.excerpt}
              </blockquote>
            </Reveal>

            <div className="border-y border-border py-3 font-mono text-xs text-titanium">
              {post.author_role}
            </div>

            <div className="glass-metal relative h-64 overflow-hidden rounded-lg sm:h-[420px]">
              <CinematicImage
                src={post.cover_image}
                alt={post.title}
                fill
                priority
                sizes="(max-width: 768px) 100vw, 768px"
                className="object-cover"
              />
            </div>

            <div className="mt-2 flex flex-col gap-6 text-[clamp(15px,1.15vw,18px)] leading-relaxed text-soft-white">
              {blocks.map((block, i) => {
                if (block.startsWith("### ")) {
                  return (
                    <h2
                      key={i}
                      className="mt-4 font-display text-2xl font-bold tracking-tight text-soft-white [text-wrap:balance]"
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
                        ? "text-titanium [text-wrap:pretty] first-letter:float-left first-letter:mr-3 first-letter:font-display first-letter:text-6xl first-letter:font-bold first-letter:leading-[0.82] first-letter:text-accent"
                        : "text-titanium [text-wrap:pretty]"
                    }
                  >
                    {block}
                  </p>
                );
              })}
            </div>
          </div>
        </article>

        {/* Previous / Next Article Dispatch Cards */}
        {(prevPost || nextPost) && (
          <section className="border-t border-border bg-surface-secondary/70 py-12">
            <div className="mx-auto flex max-w-3xl flex-col gap-5 px-[clamp(16px,4vw,32px)]">
              <span className="font-mono text-xs uppercase tracking-widest text-accent-secondary">
                CONTINUE READING
              </span>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {prevPost ? (
                  <Link href={`/journal/${prevPost.slug}`} className="group block">
                    <TiltCard className="flex h-full flex-col justify-between gap-2 p-5">
                      <span className="inline-flex items-center gap-1 font-mono text-[11px] text-titanium group-hover:text-accent-secondary">
                        <ArrowLeft className="h-3.5 w-3.5" /> PREVIOUS DISPATCH
                      </span>
                      <h3 className="font-display text-lg font-bold text-soft-white group-hover:text-accent">
                        {prevPost.title}
                      </h3>
                    </TiltCard>
                  </Link>
                ) : (
                  <div />
                )}

                {nextPost && (
                  <Link href={`/journal/${nextPost.slug}`} className="group block">
                    <TiltCard className="flex h-full flex-col justify-between gap-2 p-5 text-right">
                      <span className="inline-flex items-center justify-end gap-1 font-mono text-[11px] text-titanium group-hover:text-accent-secondary">
                        NEXT DISPATCH <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                      <h3 className="font-display text-lg font-bold text-soft-white group-hover:text-accent">
                        {nextPost.title}
                      </h3>
                    </TiltCard>
                  </Link>
                )}
              </div>
            </div>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
