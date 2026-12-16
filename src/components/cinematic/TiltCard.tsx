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
  const [active, setActive] = useState(false);

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceEffects || e.pointerType === "touch") return;
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * maxTilt * 2;
    const ry = (px - 0.5) * maxTilt * 2;
    setTransform(
      `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateZ(2px)`
    );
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
      {children}
    </div>
  );
}
