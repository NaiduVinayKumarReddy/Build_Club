import type { Metadata } from "next";
import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { DraftPreviewBanner } from "@/components/site/DraftPreviewBanner";
import { canPreviewDrafts } from "@/lib/auth/draft-preview";
import { getJournalPostBySlug } from "@/lib/data/repository";
import { formatDateShort } from "@/lib/utilities/cn";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getJournalPostBySlug((await params).slug);
  if (!post) return { title: "Journal", robots: { index: false } };
  return {
    title: post.title,
    description: post.excerpt,
    alternates: { canonical: `/journal/${post.slug}` },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.excerpt,
      images: [post.cover_image],
    },
  };
}

/** Plain text only: blank lines split paragraphs, "## " starts a heading, "- " a list item. */
function ArticleBody({ content }: { content: string }) {
  const blocks = content.replace(/\r\n/g, "\n").split(/\n{2,}/).filter((b) => b.trim());
  return (
    <div className="flex flex-col gap-5 text-[17px] leading-[1.75] text-text-secondary">
      {blocks.map((block, i) => {
        const lines = block.trim().split("\n");
        if (lines.length === 1 && lines[0].startsWith("## ")) {
          return (
            <h2
              key={i}
              className="mt-5 font-display text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl"
            >
              {lines[0].slice(3)}
            </h2>
          );
        }
        if (lines.every((line) => line.startsWith("- "))) {
          return (
            <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-accent">
              {lines.map((line, j) => (
                <li key={j}>{line.slice(2)}</li>
              ))}
            </ul>
          );
        }
        return (
          <p key={i} className="whitespace-pre-line">
            {block.trim()}
          </p>
        );
      })}
    </div>
  );
}

export default async function JournalPostPage({ params }: Props) {
  const { slug } = await params;
  const post =
    (await getJournalPostBySlug(slug)) ??
    ((await canPreviewDrafts("journal")) ? await getJournalPostBySlug(slug, true) : null);
  if (!post) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-surface text-on-surface">
      <SiteHeader />
      {!post.is_published && <DraftPreviewBanner />}
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <article className="mx-auto max-w-[1200px] px-gutter-md md:px-gutter-lg py-[clamp(28px,4vw,56px)]">
          <Link
            href="/journal"
            className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-accent-secondary hover:text-accent-text"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Journal</span>
          </Link>
          <header className="mt-4 max-w-5xl">
            <h1 className="max-w-4xl text-balance font-display text-display-md-mobile text-on-surface md:text-display-md">
              {post.title}
            </h1>
            <p className="mt-5 max-w-[60ch] text-lg leading-relaxed text-text-secondary">
              {post.excerpt}
            </p>
          </header>
          <div className="relative mt-8 aspect-[4/3] overflow-hidden bg-surface-secondary sm:aspect-[21/9]">
            <CinematicImage
              src={post.cover_image}
              alt=""
              fill
              priority
              sizes="(max-width: 1360px) 100vw, 1264px"
              className="object-cover"
            />
          </div>
          <div className="mt-10 grid gap-8 lg:grid-cols-[220px_minmax(0,68ch)] lg:gap-16">
            <aside className="border-t border-border-strong pt-4 text-sm leading-relaxed">
              <p className="font-semibold">{post.author_name}</p>
              {post.author_role && <p className="text-text-secondary">{post.author_role}</p>}
              <p className="mt-3 font-mono text-xs text-text-muted">
                {post.published_at ? formatDateShort(post.published_at) : "Not published"}
                <br />
                {post.category}
                <br />
                {post.reading_time_minutes} min read
              </p>
            </aside>
            <ArticleBody content={post.content} />
          </div>
        </article>
      </main>
      <SiteFooter />
    </div>
  );
}
