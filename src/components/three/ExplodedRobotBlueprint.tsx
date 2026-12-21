"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useDeviceTier } from "@/hooks/useDeviceTier";
import { cn } from "@/lib/utilities/cn";

const ExplodedRobotCanvas = dynamic(
  () =>
    import("@/components/three/SceneCanvas").then((m) => {
      const Canvas = m.SceneCanvas;
      return function SavedExplodedRobotR3F({
        progressRef,
      }: {
        progressRef: React.RefObject<number>;
      }) {
        return (
          <Canvas cameraPosition={[0, 0.15, 5.8]} fov={38}>
            <LazyExplodedRobot progressRef={progressRef} />
          </Canvas>
        );
      };
    }),
  { ssr: false }
);

const LazyExplodedRobot = dynamic(
  () => import("@/components/three/ExplodedRobotScene").then((m) => m.ExplodedRobotScene),
  { ssr: false }
);

const CALLOUTS = [
  {
    id: "lidar",
    label: "LIDAR",
    spec: "360° ToF SLAM // 12Hz",
    boxClass: "top-[6%] left-[4%] sm:left-[5%]",
    linePath: "M 135 28 L 195 28 L 245 64",
    dot: { cx: 245, cy: 64 },
  },
  {
    id: "servo",
    label: "SERVO",
    spec: "BLDC 18 Nm // CAN-FD",
    boxClass: "top-[28%] right-[3%] sm:right-[4%]",
    linePath: "M 365 128 L 328 128 L 308 148",
    dot: { cx: 308, cy: 148 },
  },
  {
    id: "pcb",
    label: "PCB",
    spec: "STM32H7 + ESP32-S3 // 4-LAYER",
    boxClass: "bottom-[28%] left-[3%] sm:left-[5%]",
    linePath: "M 135 232 L 195 232 L 242 182",
    dot: { cx: 242, cy: 182 },
  },
  {
    id: "battery",
    label: "BATTERY",
    spec: "6S LiFePO4 // 22.2V SMART BMS",
    boxClass: "bottom-[8%] right-[4%] sm:right-[5%]",
    linePath: "M 365 305 L 305 305 L 265 215",
    dot: { cx: 265, cy: 215 },
  },
] as const;

export interface ExplodedRobotBlueprintProps {
  /** Optional external assembly progress (0 = exploded, 1 = assembled). If omitted, scrubs with scroll. */
  progress?: number;
  className?: string;
}

/**
 * Saved Exploded 3D Robot Assembly Component with SVG leader callouts
 * (LIDAR, SERVO, PCB, BATTERY). Safe to embed on any page.
 */
export function ExplodedRobotBlueprint({
  progress,
  className,
}: ExplodedRobotBlueprintProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<number>(progress ?? 0.25);
  const profile = useDeviceTier();
  const [lineProgress, setLineProgress] = useState<number>(progress ?? 0.85);

  useEffect(() => {
    if (typeof progress === "number") {
      progressRef.current = progress;
      const id = requestAnimationFrame(() => {
        setLineProgress(Math.min(1, Math.max(0.15, progress * 1.25)));
      });
      return () => cancelAnimationFrame(id);
    }

    if (profile.reducedMotion || !containerRef.current) {
      progressRef.current = 1;
      const id = requestAnimationFrame(() => setLineProgress(1));
      return () => cancelAnimationFrame(id);
    }

    gsap.registerPlugin(ScrollTrigger);
    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top 80%",
        end: "bottom 25%",
        scrub: 0.6,
        onUpdate: (self) => {
          progressRef.current = self.progress;
          setLineProgress(Math.min(1, Math.max(0.15, self.progress * 1.25)));
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [progress, profile.reducedMotion]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "hud-corners relative h-[380px] w-full overflow-hidden border border-border bg-surface-secondary dark:border-[rgba(243,241,234,0.12)] dark:bg-[#07090B] sm:h-[460px]",
        className
      )}
    >
      {/* 1px Blueprint Grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 bg-[linear-gradient(to_right,rgba(18,21,19,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(18,21,19,0.06)_1px,transparent_1px)] dark:bg-[linear-gradient(to_right,rgba(243,241,234,0.06)_1px,transparent_1px),linear-gradient(to_bottom,rgba(243,241,234,0.06)_1px,transparent_1px)]"
        style={{
          backgroundSize: "56px 56px",
        }}
      />

      {!profile.reducedMotion && (
        <ExplodedRobotCanvas progressRef={progressRef} />
      )}

      {/* SVG Leader Lines Overlay */}
      <svg
        aria-hidden="true"
        viewBox="0 0 500 360"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
        preserveAspectRatio="none"
      >
        {CALLOUTS.map((c) => {
          const dashLen = 160;
          const offset = Math.round(dashLen * (1 - lineProgress));
          return (
            <g key={c.id}>
              <path
                d={c.linePath}
                fill="none"
                stroke="#E8672A"
                strokeWidth="1.35"
                strokeDasharray={dashLen}
                strokeDashoffset={offset}
                opacity={0.88}
              />
              <circle
                cx={c.dot.cx}
                cy={c.dot.cy}
                r="3.2"
                fill="var(--accent-secondary)"
                opacity={lineProgress > 0.3 ? 1 : 0.2}
              />
            </g>
          );
        })}
      </svg>

      {/* Callout Badges */}
      {CALLOUTS.map((c) => (
        <div
          key={c.id}
          className={cn(
            "pointer-events-none absolute z-20 border border-border bg-surface/92 px-2.5 py-1.5 backdrop-blur-sm dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B]/88",
            c.boxClass
          )}
        >
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-bold tracking-wider text-accent-secondary dark:text-[#B6F23A]">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
            <span>{c.label}</span>
          </div>
          <p className="hidden font-mono text-[9px] text-text-muted sm:block">{c.spec}</p>
        </div>
      ))}
    </div>
  );
}
