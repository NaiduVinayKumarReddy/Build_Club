"use client";

import React, { useCallback, useState } from "react";
import Image, { type ImageProps } from "next/image";

/**
 * A photo that can fail with dignity: links to other sites expire, and nobody should meet a broken
 * picture. `fallback` takes its place, or nothing at all.
 */
export function SafeImage({ fallback = null, ...props }: ImageProps & { fallback?: React.ReactNode }) {
  const [failedSrc, setFailedSrc] = useState<ImageProps["src"] | null>(null);
  const { src } = props;
  // It may have failed already, before this page came to life
  const check = useCallback(
    (img: HTMLImageElement | null) => {
      if (img?.complete && img.currentSrc && img.naturalWidth === 0) setFailedSrc(src);
    },
    [src],
  );

  if (failedSrc === src) return fallback;
  return <Image {...props} ref={check} alt={props.alt} onError={() => setFailedSrc(src)} />;
}
