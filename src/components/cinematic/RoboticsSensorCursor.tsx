"use client";

import React, { useEffect, useRef, useSyncExternalStore } from "react";
import { useCinematic } from "./CinematicProvider";

type SensorState = "default" | "nav" | "button" | "scan" | "3d" | "hidden";

const emptySubscribe = () => () => {};
function getFinePointerSnapshot() {
  return (
    window.matchMedia("(pointer: fine)").matches &&
    window.matchMedia("(hover: hover)").matches
  );
}

/**
 * Precision Robotics / IoT Sensor Cursor.
 * Pure ref + requestAnimationFrame driven for zero React re-renders and zero lag.
 * Automatically yields to native cursors over inputs, text selection, touch, and reduced motion.
 */
export function RoboticsSensorCursor() {
  const { reduceEffects, cursorMode } = useCinematic();
  const isFinePointer = useSyncExternalStore(
    emptySubscribe,
    getFinePointerSnapshot,
    () => false
  );

  const rootRef = useRef<HTMLDivElement>(null);
  const reticleRef = useRef<HTMLDivElement>(null);
  const scanBeamRef = useRef<HTMLDivElement>(null);
  const rippleLayerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<SensorState>("hidden");
  const cursorModeRef = useRef(cursorMode);

  useEffect(() => {
    cursorModeRef.current = cursorMode;
  }, [cursorMode]);

  useEffect(() => {
    if (reduceEffects || !isFinePointer) return;

    const root = rootRef.current;
    const reticle = reticleRef.current;
    const scanBeam = scanBeamRef.current;
    const rippleLayer = rippleLayerRef.current;
    if (!root || !reticle || !scanBeam || !rippleLayer) return;

    let targetX = -100;
    let targetY = -100;
    let currentX = -100;
    let currentY = -100;
    let prevX = -100;
    let visible = false;
    let pressed = false;
    let touchSuppressed = false;
    let rafId = 0;
    let pressTimer = 0;

    const applyState = (next: SensorState) => {
      if (stateRef.current === next) return;
      stateRef.current = next;
      root.dataset.sensorState = next;
    };

    const resolveTargetState = (target: EventTarget | null): SensorState => {
      if (!(target instanceof Element)) {
        return cursorModeRef.current === "view"
          ? "scan"
          : cursorModeRef.current === "drag"
          ? "3d"
          : cursorModeRef.current === "link"
          ? "nav"
          : "default";
      }

      // Yield cleanly to native OS cursor for inputs, text areas, selects, and active text selection
      if (
        target.closest(
          "input, textarea, select, option, [contenteditable='true'], [data-native-cursor]"
        )
      ) {
        return "hidden";
      }

      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        return "hidden";
      }

      // Project & gallery image inspection -> scanning animation
      if (target.closest("[data-cursor='VIEW'], [data-sensor='scan']")) {
        return "scan";
      }

      // Buttons & primary CTAs -> orange activation pulse
      if (
        target.closest(
          "button, [role='button'], .anamorphic-btn, input[type='submit'], input[type='button']"
        )
      ) {
        return "button";
      }

      // Navigation links & standard links -> subtle focus indicator
      if (target.closest("header a, nav a, a[href]")) {
        return "nav";
      }

      // 3D objects / TiltCards / 3D Team Stage -> subtle interactive response
      if (target.closest("[data-cursor='DRAG'], [data-sensor='3d'], canvas")) {
        return "3d";
      }

      if (cursorModeRef.current === "view") return "scan";
      if (cursorModeRef.current === "drag") return "3d";
      if (cursorModeRef.current === "link") return "nav";
      return "default";
    };

    const spawnRipple = (x: number, y: number, mode: SensorState) => {
      const ring = document.createElement("span");
      ring.className = "sensor-click-ripple";
      ring.dataset.mode = mode;
      ring.style.left = `${x}px`;
      ring.style.top = `${y}px`;
      rippleLayer.appendChild(ring);
      window.setTimeout(() => {
        ring.remove();
      }, 320);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        touchSuppressed = true;
        root.style.opacity = "0";
        return;
      }
      if (touchSuppressed) touchSuppressed = false;

      if (!visible) {
        currentX = e.clientX;
        currentY = e.clientY;
        prevX = e.clientX;
        visible = true;
      }
      targetX = e.clientX;
      targetY = e.clientY;

      const nextState = resolveTargetState(e.target);
      applyState(nextState);
      root.style.opacity = nextState === "hidden" ? "0" : "1";
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch" || stateRef.current === "hidden") return;
      pressed = true;
      reticle.dataset.pressed = "true";
      window.clearTimeout(pressTimer);
      pressTimer = window.setTimeout(() => {
        pressed = false;
        reticle.dataset.pressed = "false";
      }, 110);
      spawnRipple(e.clientX, e.clientY, stateRef.current);
    };

    const onPointerLeave = () => {
      visible = false;
      root.style.opacity = "0";
    };

    const onTouchStart = () => {
      touchSuppressed = true;
      root.style.opacity = "0";
    };

    const onSelectionChange = () => {
      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        applyState("hidden");
        root.style.opacity = "0";
      }
    };

    const tick = () => {
      if (visible && !touchSuppressed) {
        // High-responsiveness lerp (~0.45) for crisp precision without lag
        currentX += (targetX - currentX) * 0.45;
        currentY += (targetY - currentY) * 0.45;

        const vx = Math.max(-14, Math.min(14, currentX - prevX));
        prevX = currentX;

        root.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0)`;

        // Subtle interactive tilt in 3D mode, subtle stability in others
        if (stateRef.current === "3d") {
          const rot = vx * 1.15;
          reticle.style.setProperty("--sensor-tilt", `${rot.toFixed(2)}deg`);
        } else if (!pressed) {
          reticle.style.setProperty("--sensor-tilt", "0deg");
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    document.addEventListener("mouseleave", onPointerLeave);
    document.addEventListener("selectionchange", onSelectionChange);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.clearTimeout(pressTimer);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("touchstart", onTouchStart);
      document.removeEventListener("mouseleave", onPointerLeave);
      document.removeEventListener("selectionchange", onSelectionChange);
    };
  }, [reduceEffects, isFinePointer]);

  if (reduceEffects || !isFinePointer) return null;

  return (
    <>
      <div
        ref={rootRef}
        aria-hidden="true"
        data-sensor-state="hidden"
        className="sensor-cursor-root pointer-events-none fixed top-0 left-0 z-[70] hidden opacity-0 md:block"
      >
        <div ref={reticleRef} className="sensor-reticle" data-pressed="false">
          {/* Four subtle mechanical corner brackets */}
          <span className="sensor-bracket sensor-bracket-tl" />
          <span className="sensor-bracket sensor-bracket-tr" />
          <span className="sensor-bracket sensor-bracket-bl" />
          <span className="sensor-bracket sensor-bracket-br" />

          {/* Four subtle directional tick markers (N / S / E / W) */}
          <span className="sensor-tick sensor-tick-n" />
          <span className="sensor-tick sensor-tick-s" />
          <span className="sensor-tick sensor-tick-e" />
          <span className="sensor-tick sensor-tick-w" />

          {/* Tiny teal / orange IoT signal LEDs */}
          <span className="sensor-led sensor-led-teal" />
          <span className="sensor-led sensor-led-orange" />

          {/* Subtle scanning beam */}
          <div ref={scanBeamRef} className="sensor-scan-beam" />

          {/* Small central glowing sensor point */}
          <span className="sensor-core-point" />
        </div>
      </div>

      {/* Electronic click ripple container */}
      <div
        ref={rippleLayerRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[69] hidden overflow-hidden md:block"
      />
    </>
  );
}
