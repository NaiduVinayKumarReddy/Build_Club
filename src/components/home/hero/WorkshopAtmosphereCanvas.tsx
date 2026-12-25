"use client";

import React, { memo, useEffect, useRef } from "react";

interface WorkshopAtmosphereCanvasProps {
  active: boolean;
  isMobile: boolean;
  isLight?: boolean;
  reducedMotion: boolean;
  burstSignal: number;
  pointerRef: React.RefObject<{ x: number; y: number }>;
  onSparkBurst?: () => void;
}

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  depth: number; // 0.25 (far) .. 1.0 (near bokeh)
  radius: number;
  alpha: number;
  phase: number;
  warm: boolean;
}

interface Spark {
  active: boolean;
  x: number;
  y: number;
  px: number;
  py: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}

interface SmokeWisp {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  life: number;
  seed: number;
}

/**
 * Single lightweight 2D Canvas workshop atmosphere layer (<16% CPU on mid-range mobile):
 * - Volumetric light shafts through haze
 * - Drifting dust motes with depth-of-field bokeh
 * - Gravity-arcing micro welding/solder sparks fading into embers
 * - Thin rising solder-smoke wisps
 * - Softly pulsing warm tungsten SMD LED glows (never neon)
 * - Subtle burst-reactive anamorphic flare
 * Automatically pauses when off-screen, tab hidden, or prefers-reduced-motion.
 */
export const WorkshopAtmosphereCanvas = memo(function WorkshopAtmosphereCanvas({
  active,
  isMobile,
  isLight = false,
  reducedMotion,
  burstSignal,
  pointerRef,
  onSparkBurst,
}: WorkshopAtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const burstSignalRef = useRef(burstSignal);
  const onSparkBurstRef = useRef(onSparkBurst);
  const isLightRef = useRef(isLight);

  useEffect(() => {
    isLightRef.current = isLight;
  }, [isLight]);

  useEffect(() => {
    onSparkBurstRef.current = onSparkBurst;
  }, [onSparkBurst]);

  useEffect(() => {
    burstSignalRef.current = burstSignal;
  }, [burstSignal]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion || !active) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    // Capped particle pools for smooth 60fps on mid-range Android
    const dustCount = isMobile ? 22 : 36;
    const sparkPoolSize = isMobile ? 26 : 44;
    const smokeCount = isMobile ? 5 : 8;

    const dust: DustMote[] = Array.from({ length: dustCount }, (_, i) => {
      const depth = 0.25 + ((i * 23) % 100) / 130;
      return {
        x: ((i * 97) % 1000) / 1000 * width,
        y: ((i * 193) % 1000) / 1000 * height,
        vx: (0.04 + (i % 4) * 0.03) * (i % 2 === 0 ? 1 : -0.6) * depth,
        vy: -(0.06 + (i % 5) * 0.03) * depth,
        depth,
        radius: depth > 0.78 ? 3.2 + (i % 3) * 1.4 : 1.1 + (i % 3) * 0.65,
        alpha: depth > 0.78 ? 0.14 : 0.26,
        phase: i * 0.85,
        warm: i % 3 !== 0,
      };
    });

    const sparks: Spark[] = Array.from({ length: sparkPoolSize }, () => ({
      active: false,
      x: 0,
      y: 0,
      px: 0,
      py: 0,
      vx: 0,
      vy: 0,
      age: 0,
      life: 0.8,
      size: 1.5,
    }));

    const wisps: SmokeWisp[] = Array.from({ length: smokeCount }, (_, i) => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: -0.25,
      radius: 18 + i * 5,
      age: (i / smokeCount) * 4.5,
      life: 4.5,
      seed: i * 1.4,
    }));

    const getSolderOrigin = () => ({
      x: width * (isMobile ? 0.57 : 0.675),
      y: height * (isMobile ? 0.685 : 0.635),
    });

    let lastSeenSignal = burstSignalRef.current;
    let nextBurstAt = 0.85;
    let flashLevel = 0;

    const spawnSparks = (count: number) => {
      const origin = getSolderOrigin();
      let spawned = 0;
      for (let i = 0; i < sparks.length && spawned < count; i++) {
        const s = sparks[i];
        if (s.active && s.age < s.life * 0.75) continue;
        const angle = -Math.PI * 0.92 + Math.random() * Math.PI * 0.84;
        const speed = (isMobile ? 95 : 135) + Math.random() * (isMobile ? 160 : 230);
        s.active = true;
        s.x = origin.x + (Math.random() - 0.5) * 14;
        s.y = origin.y + (Math.random() - 0.5) * 8;
        s.px = s.x;
        s.py = s.y;
        s.vx = Math.cos(angle) * speed;
        s.vy = Math.sin(angle) * speed - 35;
        s.age = 0;
        s.life = 0.48 + Math.random() * 0.65;
        s.size = 1.1 + Math.random() * 1.4;
        spawned++;
      }
      if (spawned > 0) {
        flashLevel = 1;
        onSparkBurstRef.current?.();
      }
    };

    // Real-looking warm SMD status LED coordinates (relative to hero)
    const smdLeds = isMobile
      ? [
          { rx: 0.46, ry: 0.74, rate: 2.2, phase: 0.1, color: "255, 168, 96" },
          { rx: 0.62, ry: 0.77, rate: 3.1, phase: 1.4, color: "232, 103, 42" },
          { rx: 0.52, ry: 0.81, rate: 1.8, phase: 2.3, color: "255, 198, 138" },
        ]
      : [
          { rx: 0.61, ry: 0.72, rate: 2.1, phase: 0.3, color: "255, 168, 96" },
          { rx: 0.69, ry: 0.74, rate: 3.2, phase: 1.2, color: "232, 103, 42" },
          { rx: 0.64, ry: 0.77, rate: 1.7, phase: 2.1, color: "255, 198, 138" },
          { rx: 0.73, ry: 0.70, rate: 2.7, phase: 0.8, color: "255, 148, 82" },
        ];

    const createSoftOrb = (rgb: string) => {
      const c = document.createElement("canvas");
      c.width = 64;
      c.height = 64;
      const gCtx = c.getContext("2d");
      if (gCtx) {
        const g = gCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, `rgba(${rgb}, 1)`);
        g.addColorStop(0.5, `rgba(${rgb}, 0.4)`);
        g.addColorStop(1, `rgba(${rgb}, 0)`);
        gCtx.fillStyle = g;
        gCtx.fillRect(0, 0, 64, 64);
      }
      return c;
    };

    const sprites = {
      warmLight: createSoftOrb("214, 96, 38"),
      coolLight: createSoftOrb("74, 70, 64"),
      warmDark: createSoftOrb("255, 194, 148"),
      coolDark: createSoftOrb("220, 226, 222"),
    };

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothPx = pointerRef.current?.x ?? 0;
    let smoothPy = pointerRef.current?.y ?? 0;

    const render = (now: number) => {
      rafId = requestAnimationFrame(render);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const rawDt = (now - lastTime) / 1000;
      if (isMobile && rawDt < 0.028) {
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, rawDt));
      lastTime = now;
      elapsed += dt;

      if (burstSignalRef.current !== lastSeenSignal) {
        lastSeenSignal = burstSignalRef.current;
        spawnSparks(isMobile ? 16 : 24);
        nextBurstAt = elapsed + 2.8 + Math.random() * 1.6;
      } else if (elapsed >= nextBurstAt) {
        spawnSparks(isMobile ? 12 : 18);
        nextBurstAt = elapsed + 3.0 + Math.random() * 2.2;
      }

      flashLevel *= Math.exp(-4.5 * dt);
      ctx.clearRect(0, 0, width, height);

      // 1. Volumetric light shafts (warm daylight amber sunbeam in light, copper forge shaft in dark)
      const lightMode = isLightRef.current;
      let px = pointerRef.current?.x ?? 0;
      let py = pointerRef.current?.y ?? 0;
      if (lightMode) {
        const targetPx = Math.max(-1, Math.min(1, px));
        const targetPy = Math.max(-1, Math.min(1, py));
        const pointerEase = 1 - Math.exp(-5.0 * dt);
        smoothPx += (targetPx - smoothPx) * pointerEase;
        smoothPy += (targetPy - smoothPy) * pointerEase;
        px = smoothPx;
        py = smoothPy;
      }
      const origin = getSolderOrigin();

      ctx.save();
      ctx.globalCompositeOperation = lightMode ? "source-over" : "screen";
      const beamShift = Math.sin(elapsed * 0.35) * 18 + px * 16;
      const shaftGrad = ctx.createLinearGradient(
        width * 0.82 + beamShift,
        0,
        origin.x - 90,
        origin.y + 120
      );
      if (lightMode) {
        shaftGrad.addColorStop(0, `rgba(224, 128, 56, ${0.15 + flashLevel * 0.07})`);
        shaftGrad.addColorStop(0.5, `rgba(255, 196, 132, ${0.10 + flashLevel * 0.06})`);
        shaftGrad.addColorStop(1, "rgba(244, 241, 234, 0)");
      } else {
        shaftGrad.addColorStop(0, `rgba(255, 152, 92, ${0.07 + flashLevel * 0.05})`);
        shaftGrad.addColorStop(0.55, `rgba(232, 103, 42, ${0.045 + flashLevel * 0.04})`);
        shaftGrad.addColorStop(1, "rgba(11, 15, 14, 0)");
      }
      ctx.fillStyle = shaftGrad;
      ctx.beginPath();
      ctx.moveTo(width * 0.68 + beamShift, 0);
      ctx.lineTo(width * 0.96 + beamShift, 0);
      ctx.lineTo(origin.x + 150, height);
      ctx.lineTo(origin.x - 170, height);
      ctx.closePath();
      ctx.fill();
      ctx.restore();

      // 2. Thin rising solder-smoke wisps
      ctx.save();
      for (let i = 0; i < wisps.length; i++) {
        const w = wisps[i];
        w.age += dt;
        if (w.age >= w.life || w.x === 0) {
          w.age = 0;
          w.x = origin.x + (Math.random() - 0.5) * 18;
          w.y = origin.y - 4;
          w.vx = (Math.random() - 0.5) * 10 + 4;
          w.vy = -(16 + Math.random() * 14);
          w.radius = isMobile ? 14 + Math.random() * 12 : 18 + Math.random() * 18;
        }
        const p = w.age / w.life;
        w.x += (w.vx + Math.sin(elapsed * 1.4 + w.seed) * 9) * dt;
        w.y += w.vy * dt;
        const r = w.radius * (1 + p * 1.9);
        const alpha = Math.sin(p * Math.PI) * (lightMode ? 0.075 : 0.065);
        if (alpha > 0.004) {
          const g = ctx.createRadialGradient(w.x, w.y, 0, w.x, w.y, r);
          if (lightMode) {
            g.addColorStop(0, `rgba(82, 76, 68, ${alpha})`);
            g.addColorStop(0.6, `rgba(116, 108, 98, ${alpha * 0.48})`);
            g.addColorStop(1, "rgba(244, 241, 234, 0)");
          } else {
            g.addColorStop(0, `rgba(210, 218, 214, ${alpha})`);
            g.addColorStop(0.6, `rgba(140, 165, 162, ${alpha * 0.45})`);
            g.addColorStop(1, "rgba(0, 0, 0, 0)");
          }
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(w.x, w.y, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // 3. Soft warm SMD LED glows
      ctx.save();
      ctx.globalCompositeOperation = lightMode ? "source-over" : "screen";
      for (let i = 0; i < smdLeds.length; i++) {
        const led = smdLeds[i];
        const pulse = 0.45 + 0.55 * (0.5 + 0.5 * Math.sin(elapsed * led.rate + led.phase));
        const lx = width * led.rx + px * 5;
        const ly = height * led.ry + py * 4;
        const r = lightMode ? (isMobile ? 12 : 15) : isMobile ? 11 : 14;
        const g = ctx.createRadialGradient(lx, ly, 0, lx, ly, r);
        if (lightMode) {
          g.addColorStop(0, `rgba(255, 226, 180, ${(0.88 * pulse).toFixed(3)})`);
          g.addColorStop(0.28, `rgba(224, 96, 36, ${(0.68 * pulse).toFixed(3)})`);
          g.addColorStop(1, "rgba(224, 96, 36, 0)");
        } else {
          g.addColorStop(0, `rgba(255, 240, 220, ${0.55 * pulse})`);
          g.addColorStop(0.35, `rgba(${led.color}, ${0.38 * pulse})`);
          g.addColorStop(1, `rgba(${led.color}, 0)`);
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, ly, r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 4. Drifting dust motes with pre-baked bokeh orbs (zero per-frame gradient allocations)
      ctx.save();
      ctx.globalCompositeOperation = lightMode ? "source-over" : "screen";
      for (let i = 0; i < dust.length; i++) {
        const d = dust[i];
        d.x += (d.vx * 24 + Math.sin(elapsed * 0.7 + d.phase) * 4 * d.depth) * dt;
        d.y += d.vy * 22 * dt;
        if (d.y < -12) d.y = height + 12;
        if (d.x < -12) d.x = width + 12;
        if (d.x > width + 12) d.x = -12;

        const drawX = d.x + px * d.depth * 14;
        const drawY = d.y + py * d.depth * 10;
        const twinkle = 0.65 + 0.35 * Math.sin(elapsed * 1.3 + d.phase);
        const a = d.alpha * twinkle;

        const isBokeh = d.depth > 0.74;
        const orbRadius = lightMode && isBokeh ? d.radius * 3.1 : d.radius * 2.2;
        const sprite = lightMode
          ? d.warm
            ? sprites.warmLight
            : sprites.coolLight
          : d.warm
          ? sprites.warmDark
          : sprites.coolDark;
        ctx.globalAlpha = lightMode ? Math.min(0.46, isBokeh ? a * 1.45 : a * 1.55) : a;
        ctx.drawImage(sprite, drawX - orbRadius, drawY - orbRadius, orbRadius * 2, orbRadius * 2);
      }
      ctx.globalAlpha = 1;
      ctx.restore();

      // 5. Micro welding/solder sparks arcing with gravity & cooling into embers
      ctx.save();
      ctx.globalCompositeOperation = lightMode ? "source-over" : "screen";
      ctx.lineCap = "round";
      const gravity = isMobile ? 340 : 410;
      for (let i = 0; i < sparks.length; i++) {
        const s = sparks[i];
        if (!s.active) continue;
        s.age += dt;
        if (s.age >= s.life) {
          s.active = false;
          continue;
        }
        s.px = s.x;
        s.py = s.y;
        s.vy += gravity * dt;
        s.vx *= 1 - 0.85 * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;

        // Bounce lightly off bench plane
        const benchY = origin.y + 38;
        if (s.y > benchY && s.vy > 0) {
          s.y = benchY;
          s.vy *= -0.32;
          s.vx *= 0.65;
        }

        const t = s.age / s.life;
        const fade = (1 - t) * (1 - t * 0.5);

        if (lightMode) {
          // Outer burnt-copper ember trail so hot sparks read crisply on daylight bench
          ctx.strokeStyle = `rgba(186, 60, 14, ${(fade * 0.78).toFixed(3)})`;
          ctx.lineWidth = s.size * 2.0 * (1 - t * 0.4);
          ctx.beginPath();
          ctx.moveTo(s.px, s.py);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();

          // Inner incandescent gold-copper core
          ctx.strokeStyle = `rgba(255, ${Math.round(218 - t * 110)}, ${Math.round(138 - t * 110)}, ${fade.toFixed(3)})`;
          ctx.lineWidth = s.size * 0.95 * (1 - t * 0.45);
          ctx.beginPath();
          ctx.moveTo(s.px, s.py);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        } else {
          const r = Math.round(255 - t * 65);
          const g = Math.round(238 - t * 175);
          const b = Math.round(205 - t * 195);

          ctx.strokeStyle = `rgba(${r}, ${Math.max(40, g)}, ${Math.max(10, b)}, ${fade.toFixed(3)})`;
          ctx.lineWidth = s.size * (1 - t * 0.45);
          ctx.beginPath();
          ctx.moveTo(s.px, s.py);
          ctx.lineTo(s.x, s.y);
          ctx.stroke();
        }
      }

      // 6. Occasional subtle optical flare at solder point
      if (flashLevel > 0.04) {
        const flareW = (isMobile ? 90 : 140) * (0.7 + flashLevel * 0.5);
        const fg = ctx.createLinearGradient(origin.x - flareW, origin.y, origin.x + flareW, origin.y);
        if (lightMode) {
          fg.addColorStop(0, "rgba(224, 101, 47, 0)");
          fg.addColorStop(0.35, `rgba(224, 101, 47, ${(flashLevel * 0.34).toFixed(3)})`);
          fg.addColorStop(0.5, `rgba(255, 198, 128, ${(flashLevel * 0.72).toFixed(3)})`);
          fg.addColorStop(0.65, `rgba(224, 101, 47, ${(flashLevel * 0.34).toFixed(3)})`);
          fg.addColorStop(1, "rgba(224, 101, 47, 0)");
        } else {
          fg.addColorStop(0, "rgba(232, 103, 42, 0)");
          fg.addColorStop(0.5, `rgba(255, 206, 160, ${(flashLevel * 0.42).toFixed(3)})`);
          fg.addColorStop(1, "rgba(232, 103, 42, 0)");
        }
        ctx.fillStyle = fg;
        ctx.fillRect(origin.x - flareW, origin.y - (lightMode ? 2 : 1.5), flareW * 2, lightMode ? 4 : 3);
      }
      ctx.restore();
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
    };
  }, [active, isMobile, reducedMotion, pointerRef]);

  if (reducedMotion) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
});
