"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useTheme } from "@/components/theme/ThemeProvider";
import { useCinematic } from "./CinematicProvider";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { reduceEffects } = useCinematic();
  const { resolvedTheme } = useTheme();
  const isLight = resolvedTheme === "light";

  if (reduceEffects) {
    return <>{children}</>;
  }

  return (
    <>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={`wipe-${pathname}`}
          aria-hidden="true"
          initial={{ opacity: 0.32 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
          className="pointer-events-none fixed inset-0 z-40"
          style={{
            background: isLight
              ? "radial-gradient(circle at 50% 45%, rgba(224,101,47,0.14), rgba(244,241,234,0.86) 75%)"
              : "radial-gradient(circle at 50% 45%, rgba(224,101,47,0.22), rgba(11,15,14,0.85) 75%)",
          }}
        />
      </AnimatePresence>
      <motion.div
        key={pathname}
        initial={{ opacity: 0.88 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      >
        {children}
      </motion.div>
    </>
  );
}
