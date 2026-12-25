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
      initial={{ y: 12 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.45,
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
  void delay;
  return <div className={className}>{children}</div>;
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
      initial={{ scale: 1.02 }}
      whileInView={{ scale: 1 }}
      viewport={{ once: true, amount: "some" }}
      transition={{
        duration: 0.55,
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
