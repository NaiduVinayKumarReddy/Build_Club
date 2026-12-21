"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

export type CursorMode = "default" | "link" | "inspect" | "drag" | "view";

interface CinematicContextValue {
  reduceEffects: boolean;
  cursorMode: CursorMode;
  setCursorMode: (mode: CursorMode) => void;
  letterbox: boolean;
  setLetterbox: (active: boolean) => void;
  preloaderActive: boolean;
  setPreloaderActive: (active: boolean) => void;
  dockedTick: number;
  notifyNavbarDock: () => void;
  scrollLocked: boolean;
  setScrollLocked: (locked: boolean) => void;
}

const CinematicContext = createContext<CinematicContextValue | null>(null);

function subscribeReduced(cb: () => void) {
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", cb);
  return () => media.removeEventListener("change", cb);
}

function getReducedSnapshot(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CinematicProvider({ children }: { children: React.ReactNode }) {
  const reduceEffects = useSyncExternalStore(
    subscribeReduced,
    getReducedSnapshot,
    () => false
  );

  const [cursorMode, setCursorMode] = useState<CursorMode>("default");
  const [letterbox, setLetterbox] = useState(false);
  const [preloaderActive, setPreloaderActive] = useState(true);
  const [dockedTick, setDockedTick] = useState(0);
  const [scrollLocked, setScrollLocked] = useState(false);

  const notifyNavbarDock = useCallback(() => {
    setDockedTick((t) => t + 1);
  }, []);

  const value = useMemo(
    () => ({
      reduceEffects,
      cursorMode,
      setCursorMode,
      letterbox,
      setLetterbox,
      preloaderActive,
      setPreloaderActive,
      dockedTick,
      notifyNavbarDock,
      scrollLocked,
      setScrollLocked,
    }),
    [
      reduceEffects,
      cursorMode,
      letterbox,
      preloaderActive,
      dockedTick,
      notifyNavbarDock,
      scrollLocked,
    ]
  );

  return (
    <CinematicContext.Provider value={value}>
      {children}
    </CinematicContext.Provider>
  );
}

export function useCinematic() {
  const ctx = useContext(CinematicContext);
  if (!ctx) {
    throw new Error("useCinematic must be used inside CinematicProvider");
  }
  return ctx;
}
