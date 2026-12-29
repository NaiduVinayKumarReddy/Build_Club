"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { LoaderMark } from "@/components/motion/OpeningScreen";

/**
 * Pages that look the same for everybody. Personal pages (profile, registration, team passes, CMS)
 * are never fetched ahead or kept for longer than a moment.
 */
const SHARED_PAGE =
  /^\/($|(about|activities|announcements|contact|events|gallery|join|journal|projects|team)$|(events|journal|projects)\/[\w-]+$)/;

function linkTarget(e: Event): URL | null {
  const link = (e.target as Element | null)?.closest?.("a");
  if (!link?.href || link.target === "_blank" || link.hasAttribute("download")) return null;
  const to = new URL(link.href, location.href);
  if (to.origin !== location.origin || to.pathname.startsWith("/api/")) return null;
  return to.pathname === location.pathname ? null : to;
}

/**
 * Makes moving between pages feel immediate. The page starts loading when a finger or pointer
 * touches its link, and a line shows at once that it is coming. Slow connections also get the club
 * mark; a page that opens right away shows neither (see globals.css).
 */
export function PageLoader() {
  const pathname = usePathname();
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const loader = ref.current;
    if (!loader) return;
    let giveUp: number | undefined;
    const hide = () => {
      window.clearTimeout(giveUp);
      loader.hidden = true;
    };
    const onIntent = (e: Event) => {
      const to = linkTarget(e);
      if (to && SHARED_PAGE.test(to.pathname)) router.prefetch(to.pathname + to.search, { kind: "full" });
    };
    const onClick = (e: MouseEvent) => {
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || !linkTarget(e)) return;
      loader.hidden = false;
      window.clearTimeout(giveUp);
      giveUp = window.setTimeout(hide, 12_000);
    };
    hide();
    document.addEventListener("pointerover", onIntent, { passive: true });
    document.addEventListener("focusin", onIntent);
    document.addEventListener("click", onClick);
    window.addEventListener("pageshow", hide);
    window.addEventListener("popstate", hide);
    return () => {
      window.clearTimeout(giveUp);
      document.removeEventListener("pointerover", onIntent);
      document.removeEventListener("focusin", onIntent);
      document.removeEventListener("click", onClick);
      window.removeEventListener("pageshow", hide);
      window.removeEventListener("popstate", hide);
    };
  }, [pathname, router]);

  return (
    <div ref={ref} hidden className="page-loader" role="status" aria-label="Loading page">
      <span className="page-loader-line" />
      <LoaderMark />
    </div>
  );
}
