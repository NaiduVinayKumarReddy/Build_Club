"use client";

import React, { useEffect, useRef, useState } from "react";
import { Loader2, Search, Trash2, Upload, X } from "lucide-react";
import { AdminDialog } from "@/components/admin/AdminDialog";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import type { MediaItem } from "@/lib/data/media-library";
import { cn, formatDateShort } from "@/lib/utilities/cn";
import { IMAGE_ACCEPT, uploadImage } from "@/lib/utilities/upload-image";

const PAGE = 24;

const formatSize = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / 1024 / 1024).toFixed(1)} MB`
    : `${Math.max(1, Math.round(bytes / 1024))} KB`;

/** Every uploaded image. With `onPick` it becomes a chooser; without, a place to tidy up. */
export function AdminMediaLibrary({
  onPick,
  canDelete = false,
}: {
  onPick?: (url: string) => void;
  canDelete?: boolean;
}) {
  const [items, setItems] = useState<MediaItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [unusedOnly, setUnusedOnly] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const [uploading, setUploading] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [reload, setReload] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let stale = false;
    fetch("/api/admin/upload")
      .then(async (res) => {
        const body = (await res.json()) as { items?: MediaItem[]; error?: string };
        if (!res.ok || !body.items) throw new Error(body.error);
        if (!stale) setItems(body.items);
      })
      .catch(() => {
        if (!stale)
          setError("The image library could not be loaded. Reload the page to try again.");
      });
    return () => {
      stale = true;
    };
  }, [reload]);

  async function upload(files: File[]) {
    setError(null);
    const failed: string[] = [];
    for (const [index, file] of files.entries()) {
      setUploading(`Uploading ${index + 1} of ${files.length}`);
      await uploadImage(file, "general").catch((err: Error) =>
        failed.push(`${file.name}: ${err.message}`)
      );
    }
    setUploading(null);
    if (failed.length) setError(failed.join(" "));
    setReload((n) => n + 1);
  }

  async function remove(id: string) {
    setError(null);
    setConfirmId(null);
    const res = await fetch(`/api/admin/upload?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => null);
    if (res?.ok) setItems((prev) => prev?.filter((item) => item.id !== id) ?? null);
    else
      setError((await res?.json().catch(() => null))?.error ?? "The image could not be deleted.");
  }

  const q = query.trim().toLowerCase();
  const matches = (items ?? []).filter(
    (item) =>
      (!unusedOnly || item.usedIn.length === 0) &&
      (!q || [item.fileName, ...item.usedIn].some((text) => text.toLowerCase().includes(q)))
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <label className="relative flex-1">
          <span className="sr-only">Search images</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setShown(PAGE);
            }}
            placeholder="Search by file name or where it is used"
            className={cn(inputBaseClass, "pl-10")}
          />
        </label>
        {!onPick && (
          <label className="flex min-h-[44px] items-center gap-2 text-sm text-text-primary">
            <input
              type="checkbox"
              checked={unusedOnly}
              onChange={(e) => setUnusedOnly(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
            Only unused
          </label>
        )}
        <input
          ref={fileRef}
          type="file"
          multiple
          accept={IMAGE_ACCEPT}
          aria-label="Upload images to the library"
          className="hidden"
          onChange={(e) => {
            const files = [...(e.target.files ?? [])];
            e.target.value = "";
            if (files.length) void upload(files);
          }}
        />
        <Button
          type="button"
          disabled={uploading !== null}
          onClick={() => fileRef.current?.click()}
        >
          {uploading ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : (
            <Upload className="h-4 w-4" aria-hidden="true" />
          )}
          <span role="status">{uploading ?? "Upload images"}</span>
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-sm font-semibold text-status-error">
          {error}
        </p>
      )}

      {!items && !error && (
        <p role="status" className="flex items-center gap-2 py-8 text-sm text-text-secondary">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> Loading images
        </p>
      )}

      {items && matches.length === 0 && (
        <p className="py-8 text-sm text-text-secondary">
          {items.length === 0
            ? "No images yet. Everything you upload in the CMS is kept here."
            : "No image matches."}
        </p>
      )}

      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {matches.slice(0, shown).map((item) => {
          const picture = (
            <span className="block aspect-[4/3] overflow-hidden rounded border border-border">
              <CinematicImage src={item.url} alt="" fill sizes="260px" className="object-cover" />
            </span>
          );
          return (
            <li key={item.id} className="flex min-w-0 flex-col gap-1.5">
              {onPick ? (
                <button
                  type="button"
                  onClick={() => onPick(item.url)}
                  className="rounded hover:opacity-85"
                >
                  {picture}
                  <span className="sr-only">Use {item.fileName}</span>
                </button>
              ) : (
                picture
              )}
              <p className="truncate text-sm font-semibold text-text-primary" title={item.fileName}>
                {item.fileName}
              </p>
              <p className="text-xs text-text-muted">
                {formatSize(item.sizeBytes)}, {formatDateShort(item.createdAt)}
              </p>
              {!onPick && (
                <p className="line-clamp-2 text-xs text-text-secondary">
                  {item.usedIn.length > 0
                    ? `Used in ${item.usedIn.join(", ")}`
                    : "Not used anywhere"}
                </p>
              )}
              {canDelete && item.usedIn.length === 0 && (
                <button
                  type="button"
                  onBlur={() => setConfirmId(null)}
                  onClick={() =>
                    confirmId === item.id ? void remove(item.id) : setConfirmId(item.id)
                  }
                  className="inline-flex min-h-[32px] w-fit items-center gap-1.5 text-sm font-semibold text-status-error hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {confirmId === item.id ? "Delete permanently?" : "Delete"}
                  <span className="sr-only"> {item.fileName}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {matches.length > shown && (
        <Button
          type="button"
          variant="secondary"
          className="w-fit"
          onClick={() => setShown((n) => n + PAGE)}
        >
          Show more ({matches.length - shown} left)
        </Button>
      )}
    </div>
  );
}

export function AdminMediaPicker({
  onPick,
  onClose,
}: {
  onPick: (url: string) => void;
  onClose: () => void;
}) {
  return (
    <AdminDialog label="Choose an uploaded image" onClose={onClose}>
      <div className="flex max-h-full w-full max-w-4xl flex-col overflow-hidden rounded-md border border-border bg-surface">
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3">
          <h2 className="font-display text-lg font-semibold">Choose an uploaded image</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image library"
            className="inline-flex h-11 w-11 items-center justify-center rounded border border-border hover:bg-surface-secondary"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="overflow-y-auto overscroll-contain p-5">
          <AdminMediaLibrary onPick={onPick} />
        </div>
      </div>
    </AdminDialog>
  );
}
