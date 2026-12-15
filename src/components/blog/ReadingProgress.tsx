"use client";

import React, { useEffect, useState } from "react";

export function ReadingProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const total = doc.scrollHeight - window.innerHeight;
      if (total <= 0) {
        setProgress(100);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (window.scrollY / total) * 100)));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 right-0 left-0 z-50 h-1 bg-obsidian/60"
    >
      <div
        className="h-full bg-gradient-to-r from-accent to-accent-secondary transition-[width] duration-75 shadow-[0_0_10px_#E0652F]"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}
