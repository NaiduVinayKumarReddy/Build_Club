"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

export interface UseAutoplayWithTouchPauseOptions {
  /** Number of items in the loop */
  itemCount: number;
  /** Callback invoked when advancing to the next slide */
  onAdvance: () => void;
  /** Optional ref to track off-screen visibility via IntersectionObserver */
  containerRef?: React.RefObject<HTMLElement | null>;
  /** Resume delay in ms after touch/drag/hover/focus ends (default 2500ms) */
  resumeDelayMs?: number;
  /** External pause flag (e.g., flipped card or open search dialog) */
  pausedExternal?: boolean;
  /** Enable or disable autoplay entirely */
  enabled?: boolean;
}

/**
 * Reusable autoplay hook for looping carousels & showcases:
 * - Auto-advances every `delayMs` forever by default (when visible and tab active)
 * - Immediately pauses on touch, drag, hover, or focus
 * - Resumes smoothly ~2.5s after user releases / leaves / blurs
 * - Pauses automatically when tab is hidden, element is off-screen, or prefers-reduced-motion is active
 */
export function useAutoplayWithTouchPause(
  delayMs: number,
  {
    itemCount,
    onAdvance,
    containerRef,
    resumeDelayMs = 2500,
    pausedExternal = false,
    enabled = true,
  }: UseAutoplayWithTouchPauseOptions
) {
  const reducedMotion = useReducedMotion();
  const [userPaused, setUserPaused] = useState(false);
  const [inView, setInView] = useState(true);
  const [tabVisible, setTabVisible] = useState(
    () => (typeof document === "undefined" ? true : !document.hidden)
  );

  const resumeTimerRef = useRef<number | null>(null);
  const onAdvanceRef = useRef(onAdvance);

  useEffect(() => {
    onAdvanceRef.current = onAdvance;
  }, [onAdvance]);

  const clearResumeTimer = useCallback(() => {
    if (resumeTimerRef.current !== null) {
      window.clearTimeout(resumeTimerRef.current);
      resumeTimerRef.current = null;
    }
  }, []);

  const pauseNow = useCallback(() => {
    clearResumeTimer();
    setUserPaused(true);
  }, [clearResumeTimer]);

  const scheduleResume = useCallback(
    (customDelayMs?: number) => {
      clearResumeTimer();
      resumeTimerRef.current = window.setTimeout(() => {
        setUserPaused(false);
        resumeTimerRef.current = null;
      }, customDelayMs ?? resumeDelayMs);
    },
    [clearResumeTimer, resumeDelayMs]
  );

  const pauseBriefly = useCallback(
    (customDelayMs?: number) => {
      setUserPaused(true);
      scheduleResume(customDelayMs);
    },
    [scheduleResume]
  );

  useEffect(() => {
    return () => clearResumeTimer();
  }, [clearResumeTimer]);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  useEffect(() => {
    const el = containerRef?.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting);
      },
      { threshold: 0.08 }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [containerRef]);

  const isRunning =
    enabled &&
    !reducedMotion &&
    !userPaused &&
    !pausedExternal &&
    inView &&
    tabVisible &&
    itemCount > 1;

  useEffect(() => {
    if (!isRunning) return;
    const id = window.setInterval(() => {
      if (document.hidden) return;
      onAdvanceRef.current();
    }, delayMs);
    return () => window.clearInterval(id);
  }, [delayMs, isRunning]);

  const interactionProps = {
    onTouchStart: () => pauseNow(),
    onTouchEnd: () => scheduleResume(),
    onTouchCancel: () => scheduleResume(),
    onMouseEnter: () => pauseNow(),
    onMouseLeave: () => scheduleResume(),
    onFocusCapture: () => pauseNow(),
    onBlurCapture: (e: React.FocusEvent<HTMLElement>) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
        scheduleResume();
      }
    },
  };

  return {
    isRunning,
    userPaused,
    pauseNow,
    scheduleResume,
    pauseBriefly,
    interactionProps,
  };
}
