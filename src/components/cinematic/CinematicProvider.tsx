"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { setAmbientHumActive } from "@/lib/audio/forge-audio";

export type CursorMode = "default" | "link" | "inspect" | "drag" | "view";

interface CinematicContextValue {
  reduceEffects: boolean;
  setReduceEffects: (next: boolean) => void;
  toggleReduceEffects: () => void;
  soundEnabled: boolean;
  setSoundEnabled: (next: boolean) => void;
  toggleSound: () => void;
  cursorMode: CursorMode;
  setCursorMode: (mode: CursorMode) => void;
  letterbox: boolean;
  setLetterbox: (active: boolean) => void;
}

const CinematicContext = createContext<CinematicContextValue | null>(null);

const REDUCE_KEY = "buildclub-reduce-effects";
const listeners = new Set<() => void>();

function emitReduceChange() {
  listeners.forEach((l) => l());
}

function subscribeReduce(cb: () => void) {
  listeners.add(cb);
  const media = window.matchMedia("(prefers-reduced-motion: reduce)");
  media.addEventListener("change", cb);
  return () => {
    listeners.delete(cb);
    media.removeEventListener("change", cb);
  };
}

function getReduceSnapshot(): boolean {
  const stored = window.localStorage.getItem(REDUCE_KEY);
  if (stored === "true") return true;
  if (stored === "false") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function CinematicProvider({ children }: { children: React.ReactNode }) {
  const reduceEffects = useSyncExternalStore(
    subscribeReduce,
    getReduceSnapshot,
    () => false
  );

  const [soundEnabled, setSoundState] = useState(false);
  const [cursorMode, setCursorMode] = useState<CursorMode>("default");
  const [letterbox, setLetterbox] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (reduceEffects) {
      root.classList.add("reduce-effects");
    } else {
      root.classList.remove("reduce-effects");
    }
  }, [reduceEffects]);

  const setReduceEffects = useCallback((next: boolean) => {
    window.localStorage.setItem(REDUCE_KEY, next ? "true" : "false");
    emitReduceChange();
  }, []);

  const toggleReduceEffects = useCallback(() => {
    setReduceEffects(!getReduceSnapshot());
  }, [setReduceEffects]);

  const setSoundEnabled = useCallback((next: boolean) => {
    setSoundState(next);
    setAmbientHumActive(next);
  }, []);

  const toggleSound = useCallback(() => {
    setSoundState((prev) => {
      const next = !prev;
      setAmbientHumActive(next);
      return next;
    });
  }, []);

  useEffect(() => {
    return () => setAmbientHumActive(false);
  }, []);

  return (
    <CinematicContext.Provider
      value={{
        reduceEffects,
        setReduceEffects,
        toggleReduceEffects,
        soundEnabled,
        setSoundEnabled,
        toggleSound,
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
