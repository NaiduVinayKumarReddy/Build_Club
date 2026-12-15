"use client";

import React from "react";
import Image, { type ImageProps } from "next/image";
import { getBlurDataURL } from "@/lib/data/blur-placeholders";

export function CinematicImage({ src, alt, ...props }: ImageProps) {
  const srcKey = typeof src === "string" ? src : "";
  const blurDataURL = getBlurDataURL(srcKey);

  return (
    <Image
      src={src}
      alt={alt}
      placeholder={blurDataURL ? "blur" : undefined}
      blurDataURL={blurDataURL}
      {...props}
    />
  );
}
