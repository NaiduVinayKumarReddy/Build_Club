"use client";

import { useEffect, useState } from "react";
import { useReducedMotion } from "./useReducedMotion";

export type DeviceTier = "high" | "balanced" | "minimal";

export interface DeviceProfile {
  tier: DeviceTier;
  isTouch: boolean;
  isMobileViewport: boolean;
  reducedMotion: boolean;
  allowPostprocessing: boolean;
  allowDepthOfField: boolean;
  maxDpr: number;
  particleScale: number;
}

/**
 * Detects low-end / mobile hardware to automatically downgrade WebGL & postprocessing:
 * - hardwareConcurrency <= 4
 * - deviceMemory <= 4
 * - touch + small viewport
 * - navigator.connection.saveData
 */
export function useDeviceTier(): DeviceProfile {
  const reducedMotion = useReducedMotion();
  const [profile, setProfile] = useState<Omit<DeviceProfile, "reducedMotion">>({
    tier: "balanced",
    isTouch: false,
    isMobileViewport: false,
    allowPostprocessing: false,
    allowDepthOfField: false,
    maxDpr: 1.5,
    particleScale: 0.75,
  });

  useEffect(() => {
    const evaluate = () => {
      const w = window.innerWidth;
      const isMobileViewport = w < 768;
      const isTouch =
        window.matchMedia("(pointer: coarse)").matches ||
        navigator.maxTouchPoints > 0;

      const nav = navigator as Navigator & {
        deviceMemory?: number;
        connection?: { saveData?: boolean; effectiveType?: string };
      };

      const cores = navigator.hardwareConcurrency ?? 8;
      const memory = nav.deviceMemory ?? 8;
      const saveData = Boolean(nav.connection?.saveData);

      const isLowEnd =
        cores <= 4 ||
        memory <= 4 ||
        saveData ||
        (isTouch && isMobileViewport);

      if (reducedMotion || saveData) {
        setProfile({
          tier: "minimal",
          isTouch,
          isMobileViewport,
          allowPostprocessing: false,
          allowDepthOfField: false,
          maxDpr: 1,
          particleScale: 0.25,
        });
        return;
      }

      if (isLowEnd) {
        setProfile({
          tier: "minimal",
          isTouch,
          isMobileViewport,
          allowPostprocessing: false,
          allowDepthOfField: false,
          maxDpr: 1.25,
          particleScale: 0.4,
        });
        return;
      }

      if (w >= 1024 && cores >= 6 && memory >= 6 && !isTouch) {
        setProfile({
          tier: "high",
          isTouch,
          isMobileViewport,
          allowPostprocessing: true,
          allowDepthOfField: true,
          maxDpr: 1.75,
          particleScale: 1,
        });
        return;
      }

      setProfile({
        tier: "balanced",
        isTouch,
        isMobileViewport,
        allowPostprocessing: true,
        allowDepthOfField: false,
        maxDpr: 1.5,
        particleScale: 0.7,
      });
    };

    evaluate();
    window.addEventListener("resize", evaluate, { passive: true });
    return () => window.removeEventListener("resize", evaluate);
  }, [reducedMotion]);

  return { ...profile, reducedMotion };
}
