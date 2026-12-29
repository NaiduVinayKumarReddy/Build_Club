"use client";

import React, { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Code2,
  ExternalLink,
  Mail,
  Share2,
  X,
} from "lucide-react";
import {
  getMemberMonogram,
  getTierDisplayLabel,
  isPlaceholderMember,
  type MeshTeamMember,
} from "./team-mesh-types";

interface TeamDatasheetPanelProps {
  member: MeshTeamMember | null;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export function TeamDatasheetPanel({
  member,
  onClose,
  onPrev,
  onNext,
}: TeamDatasheetPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const dragStartY = useRef<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);

  // Focus management + Esc + Arrow keys + Focus Trap
  useEffect(() => {
    if (!member) return;
    closeBtnRef.current?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (e: KeyboardEvent) => {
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
      if (e.key === "Tab" && panelRef.current) {
        const focusables = panelRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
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

    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [member, onClose, onPrev, onNext]);

  const handleShare = async () => {
    if (!member || typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("member", member.slug);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard blocked in non-HTTPS context
    }
  };

  if (!member || typeof document === "undefined") return null;

  const monogram = getMemberMonogram(member);
  const placeholder = isPlaceholderMember(member);
  const hasLinks =
    Boolean(member.links.github) ||
    Boolean(member.links.linkedin) ||
    Boolean(member.links.instagram) ||
    Boolean(member.links.email);

  return createPortal(
    <div
      className="fixed inset-0 z-[80] flex items-end justify-end bg-obsidian/75 backdrop-blur-xs xl:items-stretch"
      role="dialog"
      aria-modal="true"
      aria-label={`Member datasheet: ${member.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <aside
        ref={panelRef}
        onPointerDown={(e) => {
          if (window.innerWidth >= 1280) return;
          dragStartY.current = e.clientY;
        }}
        onPointerMove={(e) => {
          if (dragStartY.current === null || window.innerWidth >= 1280) return;
          const dy = Math.max(0, e.clientY - dragStartY.current);
          setDragOffsetY(dy);
        }}
        onPointerUp={() => {
          if (dragStartY.current === null) return;
          if (dragOffsetY > 110) {
            setDragOffsetY(0);
            dragStartY.current = null;
            onClose();
            return;
          }
          setDragOffsetY(0);
          dragStartY.current = null;
        }}
        style={{
          transform: dragOffsetY > 0 ? `translateY(${dragOffsetY}px)` : undefined,
        }}
        className="flex h-[85vh] w-full flex-col justify-between overflow-y-auto rounded-t-2xl border-t border-border bg-surface shadow-2xl xl:h-full xl:w-[clamp(360px,32vw,520px)] xl:rounded-none xl:border-t-0 xl:border-l"
      >
        {/* Mobile Drag Handle */}
        <div className="flex justify-center pt-2.5 xl:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-border-strong" />
        </div>

        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="mesh-led" aria-hidden="true" />
            <span className="font-mono text-[11px] uppercase tracking-widest text-accent-secondary">
              NODE DATASHEET
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleShare}
              aria-label="Copy direct member link"
              className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-secondary px-2.5 py-1.5 font-mono text-[11px] text-titanium transition-colors hover:border-accent hover:text-soft-white cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Share</span>
                </>
              )}
            </button>
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              aria-label="Close member datasheet"
              className="inline-flex h-8 w-8 items-center justify-center rounded border border-border bg-surface-secondary text-soft-white transition-colors hover:border-accent cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Main Datasheet Content */}
        <div key={member.id} className="mesh-datasheet-scan flex flex-1 flex-col gap-6 p-6">
          {/* Chip Die + Extending Pins */}
          <div className="flex items-center gap-5">
            <div className="relative flex items-center justify-center">
              <span
                aria-hidden="true"
                className="mesh-datasheet-pins pointer-events-none absolute -inset-x-2.5 top-3 bottom-3 border-x-2 border-dashed border-accent/65"
              />
              {member.photo ? (
                <div className="relative h-24 w-24 overflow-hidden rounded-lg border-2 border-accent bg-surface-secondary">
                  <Image
                    src={member.photo}
                    alt={member.name}
                    fill
                    sizes="96px"
                    className="mesh-photo-fullcolor object-cover"
                  />
                </div>
              ) : (
                <div className="mesh-chip-frame h-24 w-24 rounded-lg font-display text-2xl font-bold text-soft-white">
                  {monogram}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1">
              <span className="inline-block rounded border border-accent/40 bg-surface-secondary px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-accent-secondary">
                {getTierDisplayLabel(member.tier)}
              </span>
              <h3 className="mt-2 font-display text-2xl font-bold leading-tight text-soft-white">
                {member.name}
              </h3>
              <p className="mt-1 text-sm font-medium text-accent-text">{member.role}</p>
            </div>
          </div>

          {/* PIN CONFIGURATION */}
          <div className="rounded-lg border border-border bg-surface-secondary p-4">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
              PIN CONFIGURATION
            </span>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <div>
                <dt className="font-mono text-[10px] uppercase text-text-muted">Team</dt>
                <dd className="mt-0.5 font-medium text-soft-white">{member.team}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-text-muted">Branch</dt>
                <dd className="mt-0.5 font-medium text-soft-white">{member.branch}</dd>
              </div>
              <div>
                <dt className="font-mono text-[10px] uppercase text-text-muted">Year</dt>
                <dd className="mt-0.5 font-medium text-soft-white">{member.year}</dd>
              </div>
            </dl>
          </div>

          {/* DESCRIPTION */}
          <div>
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
              DESCRIPTION
            </span>
            {placeholder && !member.bio ? (
              <div className="mt-2 rounded-lg border border-border bg-surface-secondary/70 p-4">
                <p className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                  Profile coming soon
                </p>
                <p className="mt-1 text-sm text-titanium">
                  Member bio, photo, skills, and project links will appear here once added to the roster.
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-titanium">{member.bio}</p>
            )}
          </div>

          {/* APPLICATIONS (Skills) */}
          {member.skills.length > 0 && (
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
                APPLICATIONS
              </span>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {member.skills.map((skill) => (
                  <span
                    key={skill}
                    className="rounded border border-border bg-surface-secondary px-2.5 py-1 font-mono text-xs text-soft-white"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* INTERFACES (Links) */}
          {hasLinks && (
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-text-muted">
                INTERFACES
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {member.links.github && (
                  <a
                    href={member.links.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-secondary px-3 py-1.5 font-mono text-xs text-soft-white hover:border-accent"
                  >
                    <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>GitHub</span>
                  </a>
                )}
                {member.links.linkedin && (
                  <a
                    href={member.links.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-secondary px-3 py-1.5 font-mono text-xs text-soft-white hover:border-accent-secondary"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>LinkedIn</span>
                  </a>
                )}
                {member.links.instagram && (
                  <a
                    href={member.links.instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-secondary px-3 py-1.5 font-mono text-xs text-soft-white hover:border-accent"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Instagram</span>
                  </a>
                )}
                {member.links.email && (
                  <a
                    href={`mailto:${member.links.email}`}
                    className="inline-flex items-center gap-1.5 rounded border border-border bg-surface-secondary px-3 py-1.5 font-mono text-xs text-soft-white hover:border-accent-secondary"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Email</span>
                  </a>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer Prev / Next */}
        <div className="flex items-center justify-between border-t border-border bg-surface-secondary px-6 py-3.5">
          <button
            type="button"
            onClick={onPrev}
            className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3.5 py-2 font-mono text-xs text-soft-white transition-colors hover:border-accent cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <span className="font-mono text-[11px] text-text-muted">← / → to step</span>
          <button
            type="button"
            onClick={onNext}
            className="inline-flex items-center gap-1.5 rounded border border-border bg-surface px-3.5 py-2 font-mono text-xs text-soft-white transition-colors hover:border-accent cursor-pointer"
          >
            <span>Next</span>
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </aside>
    </div>,
    document.body
  );
}
