"use client";

import React, { useId, useRef, useState } from "react";
import { ImageIcon, Images, Loader2, Trash2, Upload } from "lucide-react";
import { AdminMediaPicker } from "@/components/admin/AdminMediaLibrary";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utilities/cn";
import { IMAGE_ACCEPT, uploadImage, type UploadFolder } from "@/lib/utilities/upload-image";

export interface ImagePresetOption {
  label: string;
  path: string;
}

/** One image: upload it, pick an earlier upload, or paste a link. Files can be dropped on it. */
export function AdminImageInput({
  label,
  value,
  onChange,
  folder = "general",
  required = false,
  placeholder = "https://…",
  presets,
  helperText = "PNG, JPG, WEBP or GIF. Large photos are resized for you.",
  large = false,
  contain = false,
  error: fieldError,
  onBusyChange,
}: {
  label: string;
  value: string;
  onChange: (nextUrl: string) => void;
  folder?: UploadFolder;
  required?: boolean;
  placeholder?: string;
  presets?: ImagePresetOption[];
  helperText?: string;
  /** Shows the photo the way a cover is cropped. */
  large?: boolean;
  /** Shows the whole image instead of cropping it, for codes and logos. */
  contain?: boolean;
  error?: string;
  onBusyChange?: (busy: boolean) => void;
}) {
  const id = useId();
  const fileRef = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [broken, setBroken] = useState(false);
  const [picking, setPicking] = useState(false);
  const [dragging, setDragging] = useState(false);

  const trimmed = value.trim();
  const showImage = trimmed.length > 0 && !/\.(mp4|webm)$/i.test(trimmed) && !broken;
  const message = error ?? fieldError;

  function choose(url: string) {
    setBroken(false);
    setError(null);
    onChange(url);
  }

  async function handleFile(file: File) {
    setError(null);
    setProgress(0);
    onBusyChange?.(true);
    try {
      choose(await uploadImage(file, folder, setProgress));
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setProgress(null);
      onBusyChange?.(false);
    }
  }

  return (
    <div
      role="group"
      aria-labelledby={`${id}-label`}
      onDragOver={(e) => {
        e.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragging(false);
        const file = e.dataTransfer.files[0];
        if (file && progress === null) void handleFile(file);
      }}
      className={cn(
        "flex flex-col gap-3 rounded border bg-surface p-4",
        message ? "border-status-error" : dragging ? "border-accent" : "border-border"
      )}
    >
      <span id={`${id}-label`} className="text-sm font-semibold text-text-primary">
        {label}
        {required && (
          <span className="text-status-error" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </span>

      <div className={cn("flex gap-4", large ? "flex-col" : "flex-row items-start")}>
        <div
          className={cn(
            "relative flex shrink-0 items-center justify-center overflow-hidden rounded border border-border bg-surface-secondary",
            large ? "aspect-[16/9] w-full" : contain ? "h-32 w-32 bg-white" : "h-20 w-20"
          )}
        >
          {showImage ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={trimmed}
              alt={`${label} preview`}
              className={cn("h-full w-full", contain ? "object-contain" : "object-cover")}
              onError={() => setBroken(true)}
            />
          ) : (
            <span className="flex flex-col items-center gap-1 px-2 text-center text-xs text-text-muted">
              <ImageIcon className="h-5 w-5" aria-hidden="true" />
              {broken ? "This link does not open an image" : large ? "Drop a photo here" : null}
            </span>
          )}
        </div>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileRef}
              type="file"
              accept={IMAGE_ACCEPT}
              aria-label={`Upload file for ${label}`}
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (file) void handleFile(file);
              }}
            />
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={progress !== null}
              onClick={() => fileRef.current?.click()}
            >
              {progress !== null ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="h-4 w-4" aria-hidden="true" />
              )}
              <span role="status">
                {progress !== null ? `Uploading ${progress}%` : trimmed ? "Replace" : "Upload"}
              </span>
            </Button>
            <Button type="button" variant="tertiary" size="sm" onClick={() => setPicking(true)}>
              <Images className="h-4 w-4" aria-hidden="true" />
              <span>Library</span>
            </Button>
            {trimmed && (
              <Button
                type="button"
                variant="tertiary"
                size="sm"
                aria-label={`Clear ${label}`}
                onClick={() => choose("")}
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Remove</span>
              </Button>
            )}
          </div>
          <input
            aria-label={label}
            aria-invalid={message ? true : undefined}
            aria-describedby={`${id}-help`}
            required={required}
            value={value}
            onChange={(e) => choose(e.target.value)}
            placeholder={placeholder}
            className={inputBaseClass}
          />
          <p
            id={`${id}-help`}
            className={cn("text-xs", message ? "text-status-error" : "text-text-muted")}
          >
            {message ?? helperText}
          </p>
        </div>
      </div>

      {presets && presets.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-muted">Or use a club photo:</span>
          {presets.map((preset) => (
            <button
              key={preset.path}
              type="button"
              aria-pressed={trimmed === preset.path}
              onClick={() => choose(preset.path)}
              className={cn(
                "min-h-[28px] rounded-sm border px-2.5 text-xs font-semibold transition-colors",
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

      {picking && (
        <AdminMediaPicker
          onClose={() => setPicking(false)}
          onPick={(url) => {
            choose(url);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
