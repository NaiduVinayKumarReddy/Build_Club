"use client";

import React, { useEffect, useState } from "react";
import { motion } from "motion/react";
import { useCinematic } from "@/components/cinematic/CinematicProvider";

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { reduceEffects } = useCinematic();

  if (reduceEffects) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.6,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function LineMaskReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { reduceEffects } = useCinematic();

  if (reduceEffects) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={className ? `overflow-hidden ${className}` : "overflow-hidden"}>
      <motion.div
        initial={{ y: "105%", opacity: 0.25 }}
        animate={{ y: "0%", opacity: 1 }}
        transition={{
          duration: 0.8,
          delay,
          ease: [0.16, 1, 0.3, 1],
        }}
      >
        {children}
      </motion.div>
    </div>
  );
}

export function ImageMaskReveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const { reduceEffects } = useCinematic();

  if (reduceEffects) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ clipPath: "inset(8% 0% 8% 0%)", opacity: 0.55 }}
      whileInView={{ clipPath: "inset(0% 0% 0% 0%)", opacity: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.72,
        delay,
        ease: [0.16, 1, 0.3, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function HudCounter({
  value,
  suffix = "",
  pad = 2,
}: {
  value: number;
  suffix?: string;
  pad?: number;
}) {
  const { reduceEffects } = useCinematic();
  const [display, setDisplay] = useState(value);

  useEffect(() => {
    if (reduceEffects || value <= 0) {
      return;
    }
    let raf = 0;
    const duration = 900;
    const start = performance.now();

    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setDisplay(Math.round(eased * value));
      if (p < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduceEffects]);

  const shown = reduceEffects ? value : display;
  return (
    <span>
      {String(shown).padStart(pad, "0")}
      {suffix ? ` ${suffix}` : ""}
    </span>
  );
}
