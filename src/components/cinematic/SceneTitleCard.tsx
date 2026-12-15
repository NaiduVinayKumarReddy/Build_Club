"use client";

import React from "react";
import { motion } from "motion/react";
import { useCinematic } from "./CinematicProvider";

export function SceneTitleCard({
  sceneNumber,
  sceneName,
  title,
  subtitle,
  serial,
  children,
}: {
  sceneNumber: string;
  sceneName: string;
  title: string;
  subtitle: string;
  serial?: string;
  children?: React.ReactNode;
}) {
  const { reduceEffects } = useCinematic();

  return (
    <section className="atelier-grid relative overflow-hidden border-b border-border bg-surface-secondary/70 py-14 lg:py-20">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-6 px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
            <span className="h-2 w-2 rounded-full bg-accent-secondary" />
            <span>
              SCENE {sceneNumber} {"//"} {sceneName}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-[10px] tracking-widest text-text-muted tabular-nums">
              16.54° N, 81.52° E
            </span>
            {serial && (
              <span className="rounded border border-border bg-surface px-2.5 py-1 font-mono text-[10px] text-titanium tabular-nums">
                {serial}
              </span>
            )}
          </div>
        </div>

        <motion.div
          initial={reduceEffects ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
          className="flex max-w-4xl flex-col gap-3"
        >
          <h1 className="font-display text-4xl font-bold leading-[1.02] tracking-[-0.035em] text-text-primary sm:text-6xl lg:text-[68px]">
            {title}
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
            {subtitle}
          </p>
        </motion.div>

        {children}
      </div>
    </section>
  );
}
