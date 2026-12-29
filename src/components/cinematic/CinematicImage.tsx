"use client";

import React, { useEffect, useRef, useState } from "react";
import Image, { type ImageProps } from "next/image";
import { useTheme } from "@/components/theme/ThemeProvider";
import { getBlurDataURL } from "@/lib/data/blur-placeholders";
import { cn } from "@/lib/utilities/cn";

const LIGHT_ASSET_SET = new Set<string>([
  "/images/about-blueprint-sketch.webp",
  "/images/about-cnc-laser.webp",
  "/images/about-testing-rig.webp",
  "/images/activity-challenges.webp",
  "/images/activity-clinics.webp",
  "/images/activity-collab.webp",
  "/images/activity-cycles.webp",
  "/images/activity-demos.webp",
  "/images/activity-openlab.webp",
  "/images/campus-studio.webp",
  "/images/event-hackathon.webp",
  "/images/hero-workshop.webp",
  "/images/journal-hardware.webp",
  "/images/journal-hero-logbook.webp",
  "/images/macro-esp32.webp",
  "/images/macro-hardware.webp",
  "/images/macro-lora-mesh.webp",
  "/images/macro-soldering.webp",
  "/images/poster-kinetic-rig.webp",
  "/images/poster-workbench-ledger.webp",
  "/images/project-kinetic.webp",
  "/images/project-mesh.webp",
  "/images/project-rover.webp",
  "/images/workshop/backdrop-cnc-printer.webp",
  "/images/workshop/backdrop-cnc-printer-640.webp",
  "/images/workshop/backdrop-drone-pcb.webp",
  "/images/workshop/backdrop-drone-pcb-640.webp",
  "/images/workshop/backdrop-iot-desk.webp",
  "/images/workshop/backdrop-iot-desk-640.webp",
  "/images/workshop/backdrop-robot-servo.webp",
  "/images/workshop/backdrop-robot-servo-640.webp",
  "/images/workshop/faculty-holo-sheen.webp",
  "/images/workshop/film-grain-overlay.webp",
  "/images/workshop/hero-workshop-16x9.webp",
  "/images/workshop/hero-workshop-9x16.webp",
  "/images/workshop/pcb-foreground-blur.webp",
  "/images/workshop/pcb-trace-seamless.webp",
  "/images/team/copper-trace-overlay.webp",
  "/images/team/mesh-bench-backdrop.webp",
  "/images/team/pcb-board-texture.webp",
  "/images/team/qfp-chip-die.webp",
  "/images/team/robotic-gantry-arm.webp",
  "/images/team/solder-spark-sprite.webp",
]);

export function resolveThemeImageSrc(src: string, theme: "light" | "dark"): string {
  if (theme === "dark") return src;
  const normalized = src.replace(/\.jpg$/i, ".webp");
  if (LIGHT_ASSET_SET.has(normalized)) {
    return normalized.replace("/images/", "/images/light/");
  }
  return src;
}

export function CinematicImage({ src, alt, className, onLoad, ...props }: ImageProps) {
  const { resolvedTheme } = useTheme();
  const rawSrcKey = typeof src === "string" ? src : "";
  const resolvedSrc =
    typeof src === "string" ? resolveThemeImageSrc(src, resolvedTheme) : src;
  const isDynamicSrc =
    typeof resolvedSrc === "string" &&
    (/^(https?:)?\/\//i.test(resolvedSrc) ||
      resolvedSrc.startsWith("/api/") ||
      resolvedSrc.startsWith("data:"));
  const blurDataURL = isDynamicSrc ? undefined : getBlurDataURL(rawSrcKey);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (imgRef.current && imgRef.current.complete && imgRef.current.naturalWidth > 0) {
      const id = requestAnimationFrame(() => setLoaded(true));
      return () => cancelAnimationFrame(id);
    }
  }, [rawSrcKey, resolvedTheme]);

  return (
    <div
      className={cn(
        "relative overflow-hidden",
        props.fill ? "h-full w-full" : "inline-block"
      )}
      style={
        blurDataURL && resolvedTheme === "dark"
          ? {
              backgroundImage: `url(${blurDataURL})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }
          : undefined
      }
    >
      <Image
        ref={imgRef}
        src={resolvedSrc}
        alt={alt}
        unoptimized={isDynamicSrc}
        placeholder={blurDataURL && resolvedTheme === "dark" ? "blur" : undefined}
        blurDataURL={resolvedTheme === "dark" ? blurDataURL : undefined}
        onLoad={(e) => {
          setLoaded(true);
          onLoad?.(e);
        }}
        className={cn(
          "transition-opacity duration-500 ease-out",
          // Priority images are visible in the server HTML instead of waiting for JavaScript
          loaded || props.priority ? "opacity-100" : "opacity-0",
          className
        )}
        {...props}
      />
    </div>
  );
}
