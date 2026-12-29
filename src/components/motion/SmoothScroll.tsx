"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/**
 * Gives a mouse wheel the glide a phone already has. Touch screens keep their own scrolling, which
 * is smoother than anything a script can do. Off in the CMS and for people who prefer less motion.
 */
export function SmoothScroll() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    const wanted = window.matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let lenis: { destroy: () => void } | null = null;
    let current = true;

    const apply = async () => {
      lenis?.destroy();
      lenis = null;
      if (!wanted.matches) return;
      const { default: Lenis } = await import("lenis");
      if (!current || lenis || !wanted.matches) return;
      lenis = new Lenis({
        autoRaf: true,
        lerp: 0.12,
        anchors: true,
        allowNestedScroll: true,
        stopInertiaOnNavigate: true,
        // An open menu or dialog holds the page still
        virtualScroll: () => document.documentElement.style.overflow !== "hidden",
        prevent: (node) => node.tagName === "DIALOG",
      });
    };

    void apply();
    const onChange = () => void apply();
    wanted.addEventListener("change", onChange);
    // Starting afresh on every page keeps a glide from carrying over into the next one
    return () => {
      current = false;
      wanted.removeEventListener("change", onChange);
      lenis?.destroy();
    };
  }, [pathname]);

  return null;
}
