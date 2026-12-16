"use client";

import React, {
  createContext,
  useContext,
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

  return (
    <CinematicContext.Provider
      value={{
        reduceEffects,
        cursorMode,
        setCursorMode,
        letterbox,
        setLetterbox,
      }}
    >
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
