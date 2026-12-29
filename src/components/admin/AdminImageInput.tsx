"use client";

import React, { useRef, useState } from "react";
import { ImageIcon, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { inputBaseClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utilities/cn";

export interface ImagePresetOption {
  label: string;
  path: string;
}

export function AdminImageInput({
  label,
  value,
  onChange,
  folder = "general",
  required = false,
  placeholder = "Paste image URL (https://...) or upload from computer",
  presets,
  helperText = "Upload PNG/JPG/WEBP/GIF (up to 5 MB) from your computer or paste any image link.",
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: "gallery" | "team" | "events" | "projects" | "journal" | "components" | "general";
  required?: boolean;
  placeholder?: string;
  presets?: ImagePresetOption[];
  helperText?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [brokenPreview, setBrokenPreview] = useState(false);

  const trimmed = value.trim();
  const isImageUrl =
    trimmed.length > 0 &&
    !trimmed.endsWith(".mp4") &&
    !trimmed.endsWith(".webm");

  async function handleFileSelect(file: File) {
    setError(null);
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("folder", folder);
      fd.append("file", file);
      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: fd,
      });
      const json = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !json.url) {
        setError(json.error || "Could not upload image.");
        return;
      }
      setBrokenPreview(false);
      onChange(json.url);
    } catch {
      setError("Network error while uploading image.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded border border-border bg-surface p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-primary">
          {label}
          {required ? <span className="ml-1 text-accent-text">*</span> : null}
        </span>
        <div className="flex items-center gap-2">
          <input
            ref={fileRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="sr-only"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileSelect(file);
              e.target.value = "";
            }}
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-strong bg-surface-secondary px-3 py-1.5 font-mono text-[11px] font-semibold text-text-primary transition-colors hover:border-accent hover:text-accent-text disabled:opacity-60"
          >
            {uploading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{uploading ? "Uploading..." : "Upload Image"}</span>
          </button>
          {!required && trimmed && (
            <button
              type="button"
              onClick={() => {
                setBrokenPreview(false);
                onChange("");
              }}
              aria-label={`Clear ${label}`}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border px-2.5 py-1.5 font-mono text-[11px] text-status-error hover:bg-surface-secondary"
            >
              <Trash2 className="h-3 w-3" aria-hidden="true" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-surface-secondary">
          {isImageUrl && !brokenPreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={trimmed}
              alt="Selected preview"
              className="h-full w-full object-cover"
              onError={() => setBrokenPreview(true)}
            />
          ) : (
            <ImageIcon className="h-5 w-5 text-text-muted" aria-hidden="true" />
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="relative">
            <Link2
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-text-muted"
              aria-hidden="true"
            />
            <input
              aria-label={label}
              required={required}
              value={value}
              onChange={(e) => {
                setBrokenPreview(false);
                setError(null);
                onChange(e.target.value);
              }}
              placeholder={placeholder}
              className={cn(inputBaseClass, "pl-8")}
            />
          </div>
          <p className="font-mono text-[10px] text-text-muted">{helperText}</p>
        </div>
      </div>

      {error && (
        <p role="alert" className="text-xs font-medium text-status-error">
          {error}
        </p>
      )}

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
          <span className="font-mono text-[10px] uppercase text-text-muted">Presets:</span>
          {presets.map((preset) => (
            <button
              key={preset.path}
              type="button"
              onClick={() => {
                setBrokenPreview(false);
                setError(null);
                onChange(preset.path);
              }}
              className={cn(
                "cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold transition-colors",
                trimmed === preset.path
                  ? "border-accent bg-accent text-on-accent"
                  : "border-border bg-surface-secondary text-text-secondary hover:border-accent"
              )}
            >
              {preset.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
