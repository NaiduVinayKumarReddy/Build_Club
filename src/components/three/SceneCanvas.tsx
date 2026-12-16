"use client";

import React, { Suspense, useRef } from "react";
import { Canvas } from "@react-three/fiber";
import * as THREE from "three";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import { useInView } from "@/hooks/useInView";
import { cn } from "@/lib/utilities/cn";

interface SceneCanvasProps {
  children: React.ReactNode;
  className?: string;
  cameraPosition?: [number, number, number];
  fov?: number;
  fallback?: React.ReactNode;
  alwaysRender?: boolean;
}

/**
 * Shared R3F Canvas container:
 * - Caps DPR <= 1.75 (automatically downgraded on mobile/low-end)
 * - Pauses render loop when off-screen via IntersectionObserver
 * - Configures ACESFilmic tone mapping for cinematic contrast
 */
export function SceneCanvas({
  children,
  className,
  cameraPosition = [0, 1.2, 5.2],
  fov = 40,
  fallback = null,
  alwaysRender = false,
}: SceneCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const inView = useInView(containerRef, { rootMargin: "160px 0px", threshold: 0.01 });
  const profile = useDeviceTier();

  const shouldLoop = (inView || alwaysRender) && !profile.reducedMotion;

  return (
    <div ref={containerRef} className={cn("relative h-full w-full", className)}>
      <Canvas
        dpr={[1, profile.maxDpr]}
        frameloop={shouldLoop ? "always" : "demand"}
        camera={{ position: cameraPosition, fov, near: 0.1, far: 60 }}
        gl={{
          alpha: true,
          antialias: profile.tier === "high",
          powerPreference: "high-performance",
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
        shadows={profile.tier === "high"}
      >
        <Suspense fallback={fallback}>{children}</Suspense>
      </Canvas>
    </div>
  );
}
