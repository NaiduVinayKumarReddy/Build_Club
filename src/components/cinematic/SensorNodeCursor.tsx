"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { useCinematic } from "./CinematicProvider";
import "./sensor-cursor.css";

type SensorNodeState = "idle" | "lock" | "drag" | "ping" | "scan" | "crosshair" | "hidden";

const emptySubscribe = () => () => {};
function getFinePointerSnapshot() {
  return (
    window.matchMedia("(pointer: fine)").matches &&
    window.matchMedia("(hover: hover)").matches
  );
}

const MAX_TRAIL_POINTS = 7;

/**
 * Global "Sensor Node" robotics + IoT cursor.
 * Single RAF loop, zero React state per frame, delegated pointer listeners,
 * orthogonal PCB trace tail, data-cursor attribute API, and clean native-cursor fallback.
 */
export function SensorNodeCursor() {
  const { reduceEffects } = useCinematic();
  const isFinePointer = useSyncExternalStore(
    emptySubscribe,
    getFinePointerSnapshot,
    () => false
  );

  const layerRef = useRef<HTMLDivElement>(null);
  const coreRef = useRef<HTMLDivElement>(null);
  const ringWrapRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const tracePathRef = useRef<SVGPathElement>(null);
  const holdCircleRef = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!isFinePointer) return;

    const layer = layerRef.current;
    const core = coreRef.current;
    const ringWrap = ringWrapRef.current;
    const labelEl = labelRef.current;
    const tracePath = tracePathRef.current;
    const holdCircle = holdCircleRef.current;
    if (!layer || !core || !ringWrap || !labelEl || !tracePath || !holdCircle) return;

    let targetX = -100;
    let targetY = -100;
    let ringX = -100;
    let ringY = -100;
    let prevRingX = -100;
    let prevRingY = -100;
    let visible = false;
    let touchSuppressed = false;
    let currentState: SensorNodeState = "hidden";
    let lastMoveTime = performance.now();
    let holdStart = 0;
    let isHolding = false;
    let magneticTarget: HTMLElement | null = null;
    let rafId = 0;

    const trail: Array<{ x: number; y: number }> = [];

    const setState = (next: SensorNodeState, labelText = "") => {
      if (currentState !== next) {
        currentState = next;
        layer.dataset.state = next;
      }
      if (labelEl.textContent !== labelText) {
        labelEl.textContent = labelText;
      }
      layer.style.opacity = next === "hidden" ? "0" : "1";
    };

    const resolveHover = (target: EventTarget | null): { state: SensorNodeState; label: string } => {
      if (!(target instanceof Element)) return { state: "idle", label: "" };

      // Yield cleanly on inputs, text selection, or the robotics hero (no ring/dot over hero robot)
      if (
        target.closest(
          ".bc-hero, input, textarea, select, option, [contenteditable='true'], [data-cursor='text']"
        )
      ) {
        return { state: "hidden", label: "" };
      }

      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        return { state: "hidden", label: "" };
      }

      const explicitEl = target.closest<HTMLElement>("[data-cursor]");
      if (explicitEl) {
        const mode = explicitEl.dataset.cursor?.toLowerCase();
        const customLabel = explicitEl.dataset.cursorLabel || "";
        if (mode === "crosshair") {
          return { state: "crosshair", label: "" };
        }
        if (mode === "ping") {
          return { state: "ping", label: customLabel || "PING" };
        }
        if (mode === "drag") {
          return { state: "drag", label: customLabel || "DRAG" };
        }
        if (mode === "scan") {
          return { state: "scan", label: customLabel || "SCAN" };
        }
        if (mode === "view") {
          return { state: "scan", label: customLabel || "VIEW" };
        }
        if (mode === "enter") {
          return { state: "lock", label: customLabel || "JOIN" };
        }
      }

      if (target.closest("img, video")) {
        return { state: "scan", label: "SCAN" };
      }

      const actionEl = target.closest<HTMLElement>("button, [role='button'], a[href]");
      if (actionEl) {
        const href = actionEl.getAttribute("href") || "";
        const txt = (actionEl.textContent || "").trim().toUpperCase();
        const label =
          actionEl.dataset.cursorLabel ||
          (href.includes("/join") || txt.includes("JOIN")
            ? "JOIN"
            : txt.includes("PLAY")
            ? "PLAY"
            : actionEl.getAttribute("target") === "_blank"
            ? "OPEN"
            : "VIEW");
        return { state: "lock", label };
      }

      return { state: "idle", label: "" };
    };

    const releaseMagnetic = () => {
      if (magneticTarget) {
        magneticTarget.style.transform = "";
        magneticTarget = null;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        touchSuppressed = true;
        setState("hidden");
        return;
      }
      if (touchSuppressed) touchSuppressed = false;

      if (!visible) {
        ringX = e.clientX;
        ringY = e.clientY;
        prevRingX = e.clientX;
        prevRingY = e.clientY;
        visible = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;
      lastMoveTime = performance.now();
      layer.dataset.idle = "false";

      const resolved = resolveHover(e.target);
      setState(resolved.state, resolved.label);

      // Subtle magnetic pull (<= 8px) only on standalone buttons not wrapped in .magnetic or TiltCard
      if (e.target instanceof Element) {
        const btn = e.target.closest<HTMLElement>("button, .anamorphic-btn");
        if (
          btn &&
          !btn.closest("[data-sensor='3d']") &&
          !btn.closest("[data-mesh-stage]") &&
          resolved.state === "lock"
        ) {
          if (magneticTarget && magneticTarget !== btn) {
            magneticTarget.style.transform = "";
          }
          magneticTarget = btn;
          const rect = btn.getBoundingClientRect();
          const dx = Math.max(-8, Math.min(8, (e.clientX - (rect.left + rect.width / 2)) * 0.14));
          const dy = Math.max(-8, Math.min(8, (e.clientY - (rect.top + rect.height / 2)) * 0.14));
          btn.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
        } else {
          releaseMagnetic();
        }
      }
    };

    const spawnLoraPulse = (x: number, y: number) => {
      if (reduceEffects) return;
      const p1 = document.createElement("span");
      p1.className = "sensor-lora-pulse";
      p1.style.left = `${x}px`;
      p1.style.top = `${y}px`;
      layer.appendChild(p1);

      const p2 = document.createElement("span");
      p2.className = "sensor-lora-pulse sensor-lora-pulse-outer";
      p2.style.left = `${x}px`;
      p2.style.top = `${y}px`;
      layer.appendChild(p2);

      window.setTimeout(() => {
        p1.remove();
        p2.remove();
      }, 540);
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || currentState === "hidden") return;
      layer.dataset.pressed = "true";
      isHolding = true;
      holdStart = performance.now();
      spawnLoraPulse(e.clientX, e.clientY);
    };

    const onPointerUp = () => {
      layer.dataset.pressed = "false";
      isHolding = false;
      layer.dataset.holding = "false";
      holdCircle.style.strokeDashoffset = "100";
    };

    const onPointerLeave = () => {
      visible = false;
      releaseMagnetic();
      setState("hidden");
    };

    const onTouchStart = () => {
      touchSuppressed = true;
      releaseMagnetic();
      setState("hidden");
    };

    // Build an orthogonal 45/90-degree PCB trace path behind the lagging ring
    const buildOrthogonalTrail = () => {
      if (reduceEffects || trail.length < 2) {
        tracePath.setAttribute("d", "");
        return;
      }
      let d = `M ${trail[0].x.toFixed(1)} ${trail[0].y.toFixed(1)}`;
      for (let i = 1; i < trail.length; i++) {
        const prev = trail[i - 1];
        const curr = trail[i];
        const midX = curr.x;
        const midY = prev.y;
        d += ` L ${midX.toFixed(1)} ${midY.toFixed(1)} L ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
      }
      tracePath.setAttribute("d", d);
    };

    const tick = (now: number) => {
      rafId = requestAnimationFrame(tick);
      if (!visible || touchSuppressed || currentState === "hidden") return;

      // Immediate core dot tracking
      core.style.transform = `translate3d(${targetX.toFixed(1)}px, ${targetY.toFixed(1)}px, 0)`;

      // Smooth 0.18 lerp on ring
      ringX += (targetX - ringX) * 0.18;
      ringY += (targetY - ringY) * 0.18;

      const vx = ringX - prevRingX;
      const vy = ringY - prevRingY;
      prevRingX = ringX;
      prevRingY = ringY;

      const speed = Math.hypot(vx, vy);
      const angle = (Math.atan2(vy, vx) * 180) / Math.PI;
      const stretch = reduceEffects ? 0 : Math.min(0.18, speed * 0.012);

      ringWrap.style.transform =
        stretch > 0.01
          ? `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0) rotate(${angle.toFixed(1)}deg) scale(${(1 + stretch).toFixed(3)}, ${(1 - stretch * 0.5).toFixed(3)}) rotate(${(-angle).toFixed(1)}deg)`
          : `translate3d(${ringX.toFixed(1)}px, ${ringY.toFixed(1)}px, 0)`;

      // Orthogonal PCB trace tail scaled by speed (capped)
      if (!reduceEffects) {
        if (speed > 0.6) {
          trail.unshift({ x: ringX, y: ringY });
          const maxPts = Math.min(MAX_TRAIL_POINTS, Math.max(2, Math.round(speed * 0.6)));
          if (trail.length > maxPts) trail.length = maxPts;
        } else if (trail.length > 0) {
          trail.pop();
        }
        buildOrthogonalTrail();
      }

      // Idle breathing after 3 seconds stationary
      if (now - lastMoveTime > 3000) {
        layer.dataset.idle = "true";
      }

      // Long-press radial progress indicator
      if (isHolding && !reduceEffects) {
        const heldMs = now - holdStart;
        if (heldMs > 160) {
          layer.dataset.holding = "true";
          const pct = Math.min(1, (heldMs - 160) / 550);
          holdCircle.style.strokeDashoffset = String(100 - pct * 100);
        }
      }
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      releaseMagnetic();
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("mouseleave", onPointerLeave);
    };
  }, [isFinePointer, reduceEffects]);

  if (!isFinePointer) return null;

  return (
    <div
      ref={layerRef}
      aria-hidden="true"
      data-state="hidden"
      data-pressed="false"
      data-idle="false"
      data-holding="false"
      className="sensor-node-layer hidden opacity-0 md:block"
    >
      {/* Orthogonal PCB Trace Tail */}
      <svg className="sensor-node-trace-svg">
        <defs>
          <linearGradient id="sensorTraceGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="var(--accent-text)" stopOpacity="0.68" />
            <stop offset="100%" stopColor="var(--accent-secondary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path
          ref={tracePathRef}
          fill="none"
          stroke="url(#sensorTraceGrad)"
          strokeWidth="1.25"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Copper 6px Core Dot */}
      <div ref={coreRef} className="sensor-node-core" />

      {/* Lagging 28px Encoder Ring + Brackets + Labels */}
      <div ref={ringWrapRef} className="sensor-node-ring-wrap">
        <div className="sensor-node-ring">
          <span className="sensor-node-tick-a" />
          <span className="sensor-node-tick-b" />
          <span className="sensor-node-scanline" />
        </div>

        <div className="sensor-node-brackets">
          <span className="sensor-node-brk sensor-node-brk-tl" />
          <span className="sensor-node-brk sensor-node-brk-tr" />
          <span className="sensor-node-brk sensor-node-brk-bl" />
          <span className="sensor-node-brk sensor-node-brk-br" />
        </div>

        <span className="sensor-node-lime-dot" />

        <div className="sensor-node-drag-glyph">
          <span>‹</span>
          <span>›</span>
        </div>

        <div className="sensor-node-crosshair" />

        <svg className="sensor-node-hold-svg" viewBox="0 0 38 38">
          <circle
            ref={holdCircleRef}
            cx="19"
            cy="19"
            r="16"
            fill="none"
            stroke="var(--accent-secondary)"
            strokeWidth="1.5"
            strokeDasharray="100"
            strokeDashoffset="100"
          />
        </svg>

        <span ref={labelRef} className="sensor-node-label" />
      </div>
    </div>
  );
}
