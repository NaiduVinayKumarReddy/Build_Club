import React from "react";
import Image from "next/image";
import { cn } from "@/lib/utilities/cn";

export type Drawing =
  | "arms"
  | "bench"
  | "drafting"
  | "gantry"
  | "motors"
  | "printer"
  | "rover"
  | "soldering";

/**
 * Opening of every inner page: the drawing first, what was built from it below. Each page has its
 * own drawing (see scripts/make-blueprints.mjs).
 */
export function PageBanner({
  title,
  description,
  drawing,
  tone = "blueprint",
}: {
  title: string;
  description: string;
  drawing: Drawing;
  tone?: "blueprint" | "mint";
}) {
  const dark = tone === "blueprint";
  return (
    <section
      className={cn(
        "relative isolate overflow-hidden",
        dark ? "on-dark bg-blueprint text-on-blueprint" : "bg-mist-mint text-on-mist-mint",
      )}
    >
      <div
        className={cn(
          "plot relative -z-10 -mb-gutter-lg aspect-[16/8] sm:aspect-[16/6] lg:absolute lg:inset-y-0 lg:right-0 lg:mb-0 lg:aspect-auto lg:w-[62%]",
        )}
      >
        <Image
          src={`/images/blueprint/${drawing}.webp`}
          alt=""
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 62vw"
          className={cn(
            "object-cover [mask-image:linear-gradient(to_bottom,#000_55%,transparent)] lg:[mask-image:linear-gradient(to_left,#000_45%,transparent)]",
            dark ? "opacity-80" : "opacity-70 [filter:brightness(0.2)]",
          )}
        />
      </div>
      <div className="page-container pb-section-sm lg:flex lg:min-h-[460px] lg:flex-col lg:justify-end lg:pt-section-lg lg:pb-section-md">
        <h1 className="poster max-w-[15ch] text-balance font-display text-display-lg-mobile md:text-display-lg">
          {title}
        </h1>
        <p
          className={cn(
            "mt-gutter-md max-w-[46ch] text-pretty font-body text-body-lg",
            dark ? "text-on-blueprint" : "text-on-surface-variant",
          )}
        >
          {description}
        </p>
      </div>
    </section>
  );
}
