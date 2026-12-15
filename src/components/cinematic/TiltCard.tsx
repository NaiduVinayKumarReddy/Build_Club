"use client";

import React, { useRef, useState } from "react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { cn } from "@/lib/utilities/cn";

export function TiltCard({
  children,
  className,
  maxTilt = 6,
  glare = true,
  hudCorners = true,
}: {
  children: React.ReactNode;
  className?: string;
  maxTilt?: number;
  glare?: boolean;
  hudCorners?: boolean;
}) {
  const { reduceEffects } = useCinematic();
  const cardRef = useRef<HTMLDivElement>(null);
  const [transform, setTransform] = useState("perspective(900px) rotateX(0deg) rotateY(0deg)");
  const [glarePos, setGlarePos] = useState({ x: 50, y: 50, active: false });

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
    setGlarePos({ x: px * 100, y: py * 100, active: true });
  };

  const handleLeave = () => {
    setTransform("perspective(900px) rotateX(0deg) rotateY(0deg) translateZ(0px)");
    setGlarePos((prev) => ({ ...prev, active: false }));
  };

  return (
    <div
      ref={cardRef}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{
        transform: reduceEffects ? undefined : transform,
        transition: glarePos.active
          ? "transform 90ms ease-out"
          : "transform 450ms cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={cn(
        "relative overflow-hidden rounded-lg glass-metal",
        hudCorners && "hud-corners",
        className
      )}
    >
      {glare && !reduceEffects && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            opacity: glarePos.active ? 1 : 0,
            background: `radial-gradient(280px circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 138, 76, 0.16), rgba(198, 242, 78, 0.05) 38%, transparent 72%)`,
          }}
        />
      )}
      {children}
    </div>
  );
}
