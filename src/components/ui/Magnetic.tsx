"use client";

import React, { useEffect, useRef } from "react";

export function Magnetic({
  children,
  strength = 0.22,
  className = "",
}: {
  children: React.ReactNode;
  strength?: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0 });
  const rafRef = useRef(0);

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const scheduleTick = () => {
    if (rafRef.current) return;
    const step = () => {
      const el = ref.current;
      if (!el) {
        rafRef.current = 0;
        return;
      }
      const dx = targetRef.current.x - currentRef.current.x;
      const dy = targetRef.current.y - currentRef.current.y;
      currentRef.current.x += dx * 0.24;
      currentRef.current.y += dy * 0.24;

      if (Math.abs(dx) < 0.08 && Math.abs(dy) < 0.08) {
        currentRef.current.x = targetRef.current.x;
        currentRef.current.y = targetRef.current.y;
        el.style.transform =
          currentRef.current.x === 0 && currentRef.current.y === 0
            ? ""
            : `translate3d(${currentRef.current.x.toFixed(1)}px, ${currentRef.current.y.toFixed(1)}px, 0)`;
        rafRef.current = 0;
        return;
      }

      el.style.transform = `translate3d(${currentRef.current.x.toFixed(1)}px, ${currentRef.current.y.toFixed(1)}px, 0)`;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  };

  function handleMove(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const dx = e.clientX - (rect.left + rect.width / 2);
    const dy = e.clientY - (rect.top + rect.height / 2);
    targetRef.current.x = Math.max(-12, Math.min(12, dx * strength));
    targetRef.current.y = Math.max(-12, Math.min(12, dy * strength));
    scheduleTick();
  }

  function handleLeave() {
    targetRef.current.x = 0;
    targetRef.current.y = 0;
    scheduleTick();
  }

  return (
    <div
      ref={ref}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      className={className}
      style={{ willChange: "transform" }}
    >
      {children}
    </div>
  );
}
