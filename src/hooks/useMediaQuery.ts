"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Hydration-safe media query hook built on useSyncExternalStore.
 * Returns `serverFallback` during SSR and initial hydration pass, then tracks live matchMedia changes.
 */
export function useMediaQuery(query: string, serverFallback = false): boolean {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      if (typeof window === "undefined") return () => {};
      const mq = window.matchMedia(query);
      mq.addEventListener("change", onStoreChange);
      return () => mq.removeEventListener("change", onStoreChange);
    },
    [query]
  );

  const getSnapshot = useCallback(() => {
    if (typeof window === "undefined") return serverFallback;
    return window.matchMedia(query).matches;
  }, [query, serverFallback]);

  return useSyncExternalStore(subscribe, getSnapshot, () => serverFallback);
}

/** True below 1024px (matches Tailwind `lg` breakpoint) */
export function useIsMobileOrTablet(): boolean {
  return useMediaQuery("(max-width: 1023px)", false);
}

/** True below 768px (matches Tailwind `md` breakpoint) */
export function useIsMobile(): boolean {
  return useMediaQuery("(max-width: 767px)", false);
}
