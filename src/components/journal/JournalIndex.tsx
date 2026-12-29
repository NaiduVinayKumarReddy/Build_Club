import React from "react";
import Link from "next/link";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import type { BlogPost } from "@/lib/types/domain";
import { formatDateShort } from "@/lib/utilities/cn";

/** Logbook-style index: ruled rows instead of another card grid. */
export function JournalIndex({ posts }: { posts: BlogPost[] }) {
  return (
    <ol className="border-t border-soft-border">
      {posts.map((post) => (
        <li key={post.id} className="border-b border-border">
          <Link
            href={`/journal/${post.slug}`}
            className="group grid grid-cols-[1fr_88px] items-start gap-x-5 gap-y-2 py-6 sm:grid-cols-[1fr_180px] md:grid-cols-[140px_1fr_240px] md:gap-x-10 md:py-8"
          >
            <p className="col-span-2 font-mono text-mono-sm text-outline md:col-span-1">
              {post.published_at && (
                <time dateTime={post.published_at} className="tabular-nums">
                  {formatDateShort(post.published_at)}
                </time>
              )}
              <span className="ml-3 md:ml-0 md:block">{post.category}</span>
            </p>
            <div>
              <h3 className="text-balance font-headline text-headline-sm text-on-surface group-hover:text-secondary md:text-headline-md">
                {post.title}
              </h3>
              <p className="mt-2.5 max-w-[60ch] text-[15px] leading-relaxed text-text-secondary">
                {post.excerpt}
              </p>
              <p className="mt-3 text-sm text-text-muted">
                {post.author_name}, {post.reading_time_minutes} min read
              </p>
            </div>
            <div className="relative aspect-square overflow-hidden rounded-md border border-soft-border sm:aspect-[4/3]">
              <CinematicImage
                src={post.cover_image}
                alt=""
                fill
                sizes="(max-width: 640px) 88px, 240px"
                className="object-cover"
              />
            </div>
          </Link>
        </li>
      ))}
    </ol>
  );
}
