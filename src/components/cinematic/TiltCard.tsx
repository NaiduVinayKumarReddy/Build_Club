"use client";

import React, { useRef, useState } from "react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { cn } from "@/lib/utilities/cn";

export function TiltCard({
  children,
  className,
  maxTilt = 6,
  glare = false,
  hudCorners = true,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  hudCorners?: boolean;
}) {
  void glare;
  const { reduceEffects } = useCinematic();
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("perspective(900px) rotateX(0deg) rotateY(0deg)");
  const [glowPos, setGlowPos] = useState({ x: 50, y: 50 });
  const [active, setActive] = useState(false);

  const clampedTilt = Math.min(6, maxTilt);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceEffects || e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    const rx = (0.5 - py) * clampedTilt * 2;
    const ry = (px - 0.5) * clampedTilt * 2;
    setTransform(
      `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(2px)`
    );
    setGlowPos({ x: px * 100, y: py * 100 });
    if (!active) setActive(true);
  };

  const handleLeave = () => {
    setTransform("perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)");
    setActive(false);
  };

  return (
    <div
      ref={cardRef}
      data-sensor="3d"
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transform: reduceEffects ? undefined : transform,
        transition: active
          ? "transform 90ms ease-out"
          : "transform 450ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={cn(
        "relative overflow-hidden rounded-lg glass-metal",
        hudCorners && "hud-corners",
        className
      )}
    >
      {/* Cursor-following Forge Glow Edge */}
      {!reduceEffects && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 rounded-lg transition-opacity duration-300"
          style={{
            opacity: active ? 1 : 0,
            padding: "1px",
            background: `radial-gradient(240px circle at ${glowPos.x}% ${glowPos.y}%, rgba(255, 138, 76, 0.72), rgba(232, 103, 42, 0.18) 45%, transparent 72%)`,
            WebkitMask: "linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)",
            WebkitMaskComposite: "xor",
            maskComposite: "exclude",
          }}
        />
      )}
      {children}
    </div>
  );
}
