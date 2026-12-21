"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { useTheme } from "@/components/theme/ThemeProvider";
import type { MeshNetworkData, MeshTeamMember } from "./team-mesh-types";

const MESH_INTRO_KEY = "buildclub-mesh-intro-v1";

interface PickAndPlaceIntroProps {
  members: MeshTeamMember[];
  network: MeshNetworkData;
  onComplete: () => void;
}

/**
 * Stage 2.1: "PICK AND PLACE" robotic gantry sequence (<= 3.8s, plays once per visit
 * inside the Mesh section when scrolled into view, skippable via Esc or Skip button).
 */
export function PickAndPlaceIntro({
  members,
  network,
  onComplete,
}: PickAndPlaceIntroProps) {
  const { reduceEffects } = useCinematic();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme !== "dark";
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [started, setStarted] = useState(false);

  const finish = useCallback(() => {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(MESH_INTRO_KEY, "1");
    }
    onComplete();
  }, [onComplete]);

  // Trigger once when scrolled into view (or immediately complete on reduced motion / already seen)
  useEffect(() => {
    if (reduceEffects) {
      finish();
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.sessionStorage.getItem(MESH_INTRO_KEY) === "1"
    ) {
      finish();
      return;
    }

    const el = hostRef.current;
    if (!el) return;

    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduceEffects, finish]);

  // Escape key skips immediately
  useEffect(() => {
    if (!started) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [started, finish]);

  useEffect(() => {
    if (!started || reduceEffects) return;
    const canvas = canvasRef.current;
    const host = hostRef.current;
    if (!canvas || !host) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      finish();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const width = host.clientWidth || 1000;
    const height = host.clientHeight || 620;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isMobile = width < 768;
    const TOTAL_MS = isMobile ? 1900 : 3500;
    const PLACE_END_MS = isMobile ? 1350 : 2550;

    // Load photoreal textures (non-blocking)
    const pcbImg = new Image();
    pcbImg.src = isLight
      ? "/images/light/team/pcb-board-texture.webp"
      : "/images/dark/team/pcb-board-texture.webp";
    const armImg = new Image();
    armImg.src = isLight
      ? "/images/light/team/robotic-gantry-arm.webp"
      : "/images/dark/team/robotic-gantry-arm.webp";
    const sparkImg = new Image();
    sparkImg.src = "/images/dark/team/solder-spark-sprite.webp";

    const cx = width * 0.5;
    const cy = height * 0.5;
    const rx = width * 0.43;
    const ry = height * 0.41;

    // Order placement in fast staggered waves: gateway -> leads -> builders/ops
    const ordered = [...members].sort((a, b) => {
      const rank = (t: MeshTeamMember["tier"]) =>
        t === "faculty" ? 0 : t === "lead" ? 1 : t === "domain-lead" ? 2 : 3;
      return rank(a.tier) - rank(b.tier);
    });

    const nodeTargets = ordered.map((m, i) => {
      const p = network.positions[m.id] ?? { x: 0, y: 0 };
      const placeAt = (i / ordered.length) * PLACE_END_MS;
      return {
        member: m,
        x: cx + p.x * rx,
        y: cy + p.y * ry,
        placeAt,
        size:
          m.tier === "faculty"
            ? 24
            : m.tier === "lead"
            ? 18
            : m.tier === "domain-lead"
            ? 16
            : 12,
      };
    });

    const start = performance.now();
    let rafId = 0;

    const draw = (now: number) => {
      const elapsed = now - start;
      ctx.clearRect(0, 0, width, height);

      // 1. PCB surface (daylight studio bone vs dark forge obsidian)
      ctx.fillStyle = isLight ? "#ECE7DC" : "#0B0F0E";
      ctx.fillRect(0, 0, width, height);
      if (pcbImg.complete && pcbImg.naturalWidth > 0) {
        ctx.save();
        ctx.globalAlpha = isLight ? 0.38 : 0.42;
        const pat = ctx.createPattern(pcbImg, "repeat");
        if (pat) {
          ctx.fillStyle = pat;
          ctx.fillRect(0, 0, width, height);
        }
        ctx.restore();
      }

      // 2. Copper trace draw phase after last chip lands
      if (elapsed > PLACE_END_MS) {
        const traceProgress = Math.min(
          1,
          (elapsed - PLACE_END_MS) / (TOTAL_MS - PLACE_END_MS)
        );
        ctx.save();
        ctx.strokeStyle = `rgba(224, 101, 47, ${0.22 + traceProgress * 0.35})`;
        ctx.lineWidth = 1.25;
        for (const edge of network.edges) {
          const sp = network.positions[edge.source];
          const tp = network.positions[edge.target];
          if (!sp || !tp) continue;
          const sx = cx + sp.x * rx;
          const sy = cy + sp.y * ry;
          const tx = cx + tp.x * rx;
          const ty = cy + tp.y * ry;
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(
            sx + (tx - sx) * traceProgress,
            sy + (ty - sy) * traceProgress
          );
          ctx.stroke();
        }
        ctx.restore();
      }

      // 3. Target pads + placed chips + solder sparks
      let activeHeadX = cx;
      let activeHeadY = cy;

      for (const nt of nodeTargets) {
        // Faint solder pad target before placement
        if (elapsed < nt.placeAt) {
          ctx.strokeStyle = "rgba(224, 101, 47, 0.22)";
          ctx.lineWidth = 1;
          ctx.strokeRect(nt.x - nt.size / 2, nt.y - nt.size / 2, nt.size, nt.size);
          continue;
        }

        const age = elapsed - nt.placeAt;
        const drop = Math.min(1, age / 140);
        const scale = 1.28 - 0.28 * drop;
        const half = (nt.size * scale) / 2;

        // Track gantry head to latest placed chip
        if (age < 170) {
          activeHeadX = nt.x;
          activeHeadY = nt.y;
        }

        // QFP Chip body
        ctx.fillStyle = isLight ? "#FBF9F4" : "#121817";
        ctx.strokeStyle =
          nt.member.tier === "faculty"
            ? isLight
              ? "#E0652F"
              : "#FF8A4C"
            : nt.member.tier === "lead" || nt.member.tier === "domain-lead"
            ? "#E0652F"
            : isLight
            ? "#8A8F8B"
            : "#3E4C49";
        ctx.lineWidth = 1.4;
        ctx.fillRect(nt.x - half, nt.y - half, half * 2, half * 2);
        ctx.strokeRect(nt.x - half, nt.y - half, half * 2, half * 2);

        // Solder spark glow on placement
        if (age < 260) {
          const sparkAlpha = 1 - age / 260;
          if (sparkImg.complete && sparkImg.naturalWidth > 0) {
            ctx.save();
            ctx.globalAlpha = sparkAlpha;
            const sSize = 46 + (age / 260) * 18;
            ctx.drawImage(sparkImg, nt.x - sSize / 2, nt.y - sSize / 2, sSize, sSize);
            ctx.restore();
          }
        }

        // Ripple power-on lime LEDs after placement phase
        if (elapsed > PLACE_END_MS) {
          const distRatio =
            Math.hypot(nt.x - cx, nt.y - cy) / Math.max(1, Math.hypot(rx, ry));
          const ledThreshold =
            PLACE_END_MS + distRatio * (TOTAL_MS - PLACE_END_MS) * 0.7;
          if (elapsed > ledThreshold) {
            ctx.fillStyle = isLight ? "#526C00" : "#C6F24E";
            ctx.beginPath();
            ctx.arc(nt.x + half - 3, nt.y - half + 3, 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // 4. Robotic gantry arm travelling across the board
      if (elapsed < PLACE_END_MS + 250) {
        const armAlpha =
          elapsed < PLACE_END_MS
            ? 0.92
            : Math.max(0, 1 - (elapsed - PLACE_END_MS) / 250);

        // Gantry X-rail bar
        ctx.save();
        ctx.globalAlpha = armAlpha * 0.6;
        ctx.strokeStyle = isLight
          ? "rgba(58, 64, 60, 0.35)"
          : "rgba(183, 192, 186, 0.35)";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, Math.max(24, activeHeadY - 46));
        ctx.lineTo(width, Math.max(24, activeHeadY - 46));
        ctx.stroke();

        // Photoreal gantry head render
        if (armImg.complete && armImg.naturalWidth > 0) {
          const armW = isMobile ? 210 : 320;
          const armH = (armW * 720) / 1280;
          ctx.globalAlpha = armAlpha;
          ctx.drawImage(
            armImg,
            activeHeadX - armW * 0.66,
            activeHeadY - armH * 0.85,
            armW,
            armH
          );
        }
        ctx.restore();
      }

      if (elapsed < TOTAL_MS) {
        rafId = requestAnimationFrame(draw);
      } else {
        finish();
      }
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [started, reduceEffects, members, network, finish, isLight]);

  if (reduceEffects) return null;

  return (
    <div
      ref={hostRef}
      className="relative h-[420px] w-full overflow-hidden rounded-xl border border-border bg-surface-secondary dark:bg-obsidian md:h-[620px]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" aria-hidden="true" />

      <div className="pointer-events-none absolute bottom-4 left-4 rounded border border-border bg-surface/90 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-accent-secondary dark:bg-obsidian/85">
        {started ? "ASSEMBLING MESH NETWORK..." : "STANDBY"}
      </div>

      <button
        type="button"
        onClick={finish}
        className="absolute right-4 bottom-4 z-10 rounded border border-border bg-surface/90 px-3 py-1.5 font-mono text-[11px] uppercase tracking-wider text-titanium transition-colors hover:border-accent hover:text-soft-white cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
}
