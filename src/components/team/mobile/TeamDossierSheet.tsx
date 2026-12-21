"use client";

import React, { useEffect, useRef } from "react";
import Image from "next/image";
import { ArrowLeft, ArrowRight, Mail, X } from "lucide-react";
import {
  getMemberMonogram,
  getTierDisplayLabel,
  isPlaceholderMember,
  type MeshTeamMember,
} from "../mesh/team-mesh-types";

const PORTRAIT_BACKDROPS = [
  "/images/team/pcb-board-texture.webp",
  "/images/team/robotic-gantry-arm.webp",
  "/images/team/mesh-bench-backdrop.webp",
  "/images/team/qfp-chip-die.webp",
  "/images/team/copper-trace-overlay.webp",
] as const;

interface TeamDossierSheetProps {
  member: MeshTeamMember | null;
  indexLabel: string;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function TeamDossierSheet({
  member,
  indexLabel,
  onClose,
  onPrev,
  onNext,
}: TeamDossierSheetProps) {
  const sheetRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dragStartY = useRef<number | null>(null);
  const dragOffset = useRef<number>(0);

  useEffect(() => {
    if (!member) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const timer = window.setTimeout(() => {
      closeRef.current?.focus();
    }, 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        onPrev();
        return;
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        onNext();
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const focusables = sheetRef.current.querySelectorAll<HTMLElement>(
          'button, a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [member, onClose, onPrev, onNext]);

  if (!member) return null;

  const isPlaceholder = isPlaceholderMember(member);
  const displayName = isPlaceholder ? member.role : member.name;
  const monogram = getMemberMonogram(member);
  const tierLabel = getTierDisplayLabel(member.tier);
  const skills =
    member.skills.length > 0
      ? member.skills
      : Array.from(new Set([member.branch, member.year, tierLabel]));
  const fallbackBg =
    PORTRAIT_BACKDROPS[
      member.id.charCodeAt(member.id.length - 1) % PORTRAIT_BACKDROPS.length
    ];

  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    dragStartY.current = e.touches[0]?.clientY ?? null;
    dragOffset.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (dragStartY.current === null || !sheetRef.current) return;
    const dy = (e.touches[0]?.clientY ?? 0) - dragStartY.current;
    if (dy > 0) {
      dragOffset.current = dy;
      sheetRef.current.style.transform = `translate3d(0, ${Math.min(180, dy)}px, 0)`;
    }
  };

  const handleTouchEnd = () => {
    if (!sheetRef.current) return;
    if (dragOffset.current > 85) {
      onClose();
    } else {
      sheetRef.current.style.transform = "";
    }
    dragStartY.current = null;
    dragOffset.current = 0;
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Member dossier: ${displayName}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-[105] flex items-end justify-center bg-[#121513]/72 backdrop-blur-sm dark:bg-[#07090B]/85"
    >
      <div
        ref={sheetRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className="bc-team-m-dossier-enter relative max-h-[90svh] w-full max-w-lg overflow-y-auto rounded-t-2xl border-t border-x border-accent/45 bg-surface p-5 pb-[calc(24px+env(safe-area-inset-bottom,0px))] shadow-[0_-20px_60px_rgba(80,40,10,0.22)] dark:border-[rgba(232,103,42,0.45)] dark:bg-[#12161A] dark:shadow-[0_-20px_60px_rgba(0,0,0,0.85)]"
      >
        {/* Drag Handle */}
        <div aria-hidden="true" className="mx-auto mb-4 h-1.5 w-12 rounded-full bg-border-strong dark:bg-[#F3F1EA]/25" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-border pb-3 dark:border-[rgba(243,241,234,0.08)]">
          <div className="font-mono text-[11px] font-semibold uppercase tracking-[0.2em] text-accent-secondary dark:text-[#B6F23A]">
            DOSSIER {"//"} {indexLabel}
          </div>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close dossier"
            className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-primary dark:border-[rgba(243,241,234,0.16)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Large Portrait */}
        <div className="relative mt-4 h-56 overflow-hidden rounded-xl border border-border bg-surface-secondary dark:border-[rgba(243,241,234,0.14)] dark:bg-[#07090B]">
          {member.photo ? (
            <Image
              src={member.photo}
              alt={displayName}
              fill
              sizes="(max-width: 767px) 92vw, 480px"
              className="object-cover"
            />
          ) : (
            <>
              <Image
                src={fallbackBg}
                alt=""
                fill
                sizes="(max-width: 767px) 92vw, 480px"
                className="object-cover opacity-35"
              />
              <div className="relative z-10 flex h-full w-full items-center justify-center">
                <div className="flex h-24 w-24 items-center justify-center rounded-full border-2 border-accent bg-surface/92 font-display text-4xl font-bold text-text-primary shadow-[0_12px_24px_rgba(224,101,47,0.25)] dark:bg-[#07090B]/90 dark:text-[#F3F1EA] dark:shadow-[0_0_24px_rgba(232,103,42,0.35)]">
                  {monogram}
                </div>
              </div>
            </>
          )}
          <div className="absolute top-3 left-3 z-20 rounded border border-accent-secondary/45 bg-surface/92 px-2.5 py-1 font-mono text-[10px] font-semibold tracking-wider text-accent-secondary dark:border-[rgba(182,242,58,0.45)] dark:bg-[#07090B]/85 dark:text-[#B6F23A]">
            {member.team}
          </div>
        </div>

        {/* Identity & Bio */}
        <div className="mt-4">
          <div className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-text dark:text-[#FF8A4C]">
            {member.role}
          </div>
          <h3 className="mt-1 font-display text-3xl font-bold tracking-tight text-text-primary dark:text-[#F3F1EA]">
            {displayName}
          </h3>
          <p className="mt-1 font-mono text-[11px] text-text-muted">
            {member.branch} · {member.year} · {tierLabel}
          </p>

          <p className="mt-3 text-sm leading-relaxed text-text-secondary dark:text-[#B7C0BA]">
            {member.bio ||
              `Active ${member.team} module contributing to BUILD CLUB hardware, firmware, and campus prototype builds.`}
          </p>
        </div>

        {/* Skills & Projects */}
        <div className="mt-4 flex flex-wrap gap-2">
          {skills.map((s, sIdx) => (
            <span
              key={`${s}-${sIdx}`}
              className="rounded border border-border bg-surface-secondary px-2.5 py-1 font-mono text-[11px] text-text-primary dark:border-[rgba(243,241,234,0.14)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
            >
              {s}
            </span>
          ))}
        </div>

        {/* Social Links + Navigation */}
        <div className="mt-5 flex items-center justify-between gap-3 border-t border-border pt-4 dark:border-[rgba(243,241,234,0.08)]">
          <div className="flex items-center gap-2">
            {member.links.email && (
              <a
                href={`mailto:${member.links.email}`}
                aria-label={`Email ${displayName}`}
                className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
              </a>
            )}
            {member.links.github && (
              <a
                href={member.links.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center rounded-lg border border-border bg-surface-secondary px-3 font-mono text-xs text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
              >
                GITHUB
              </a>
            )}
            {member.links.linkedin && (
              <a
                href={member.links.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center rounded-lg border border-border bg-surface-secondary px-3 font-mono text-xs text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
              >
                LINKEDIN
              </a>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous member"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next member"
              className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface-secondary text-text-primary dark:border-[rgba(243,241,234,0.18)] dark:bg-[#07090B] dark:text-[#F3F1EA]"
            >
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
