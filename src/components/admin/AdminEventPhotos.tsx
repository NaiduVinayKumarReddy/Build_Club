"use client";

import React, { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Images, Loader2, Upload } from "lucide-react";
import { AdminMediaPicker } from "@/components/admin/AdminMediaLibrary";
import { Field, RemoveButton, moveItem } from "@/components/admin/EditorFields";
import { CinematicImage } from "@/components/cinematic/CinematicImage";
import { Button } from "@/components/ui/Button";
import type { EventPhoto } from "@/lib/types/domain";
import { cn } from "@/lib/utilities/cn";
import { IMAGE_ACCEPT, uploadImage } from "@/lib/utilities/upload-image";

const MAX_PHOTOS = 60;

interface PendingUpload {
  key: string;
  name: string;
  progress: number;
  error?: string;
  file: File;
}

const newPhoto = (url: string): EventPhoto => ({
  id: `photo-${crypto.randomUUID()}`,
  url,
  caption: "",
  alt: "",
});

/** Photos of the event: upload many at once, caption, describe and put them in order. */
export function AdminEventPhotos({
  photos,
  onUpdate,
  coverUrl,
  onUseAsCover,
  onBusyChange,
}: {
  photos: EventPhoto[];
  /** Takes an updater, because several uploads can finish while others are still running. */
  onUpdate: (update: (photos: EventPhoto[]) => EventPhoto[]) => void;
  coverUrl: string;
  onUseAsCover: (photo: EventPhoto) => void;
  onBusyChange: (busy: boolean) => void;
}) {
  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [replacing, setReplacing] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const running = pending.some((p) => !p.error);

  const patchPending = (key: string, patch: Partial<PendingUpload>) =>
    setPending((prev) => prev.map((p) => (p.key === key ? { ...p, ...patch } : p)));

  async function run(uploads: PendingUpload[]) {
    onBusyChange(true);
    // One at a time keeps the chosen order and stays gentle on slow connections
    for (const upload of uploads) {
      try {
        const url = await uploadImage(upload.file, "events", (progress) =>
          patchPending(upload.key, { progress })
        );
        onUpdate((prev) => [...prev, newPhoto(url)]);
        setPending((prev) => prev.filter((p) => p.key !== upload.key));
      } catch (err) {
        patchPending(upload.key, { error: (err as Error).message });
      }
    }
    onBusyChange(false);
  }

  function add(files: File[]) {
    if (running) return;
    const room = MAX_PHOTOS - photos.length;
    setNotice(
      files.length > room
        ? `An event can hold ${MAX_PHOTOS} photos. The extra ones were left out.`
        : null
    );
    const uploads = files.slice(0, room).map((file) => ({
      key: crypto.randomUUID(),
      name: file.name,
      progress: 0,
      file,
    }));
    if (uploads.length === 0) return;
    setPending((prev) => [...prev.filter((p) => p.error), ...uploads]);
    void run(uploads);
  }

  const update = (id: string, patch: Partial<EventPhoto>) =>
    onUpdate((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  /** Swaps the image but keeps its caption, description and place. */
  async function replace(photo: EventPhoto, file: File) {
    setReplacing(photo.id);
    setNotice(null);
    onBusyChange(true);
    try {
      const url = await uploadImage(file, "events", () => {});
      update(photo.id, { url });
    } catch (err) {
      setNotice(`The photo was not replaced. ${(err as Error).message}`);
    } finally {
      setReplacing(null);
      onBusyChange(false);
    }
  }

  const move = (index: number, by: number) => onUpdate((prev) => moveItem(prev, index, index + by));

  return (
    <div className="flex flex-col gap-4">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          add([...e.dataTransfer.files]);
        }}
        className={cn(
          "flex flex-col items-start gap-3 rounded border border-dashed p-5",
          dragging ? "border-accent bg-highlight" : "border-border-strong bg-surface"
        )}
      >
        <p className="text-sm text-text-secondary">
          Drop photos here, or choose several at once. Large photos are resized for you.
        </p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileRef}
            type="file"
            multiple
            accept={IMAGE_ACCEPT}
            aria-label="Upload event photos"
            className="hidden"
            onChange={(e) => {
              const files = [...(e.target.files ?? [])];
              e.target.value = "";
              add(files);
            }}
          />
          <Button
            type="button"
            size="sm"
            disabled={running}
            onClick={() => fileRef.current?.click()}
          >
            {running ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Upload className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{running ? "Uploading" : "Upload photos"}</span>
          </Button>
          <Button type="button" variant="secondary" size="sm" onClick={() => setPicking(true)}>
            <Images className="h-4 w-4" aria-hidden="true" />
            <span>Choose from library</span>
          </Button>
        </div>
      </div>

      {notice && (
        <p role="alert" className="text-sm text-status-warning">
          {notice}
        </p>
      )}

      {pending.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Uploads">
          {pending.map((p) => (
            <li
              key={p.key}
              className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded border border-border bg-surface px-4 py-2 text-sm"
            >
              <span className="min-w-0 flex-1 truncate">{p.name}</span>
              {p.error ? (
                <>
                  <span role="alert" className="text-status-error">
                    {p.error}
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    disabled={running}
                    onClick={() => {
                      patchPending(p.key, { error: undefined, progress: 0 });
                      void run([p]);
                    }}
                  >
                    Try again
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setPending((prev) => prev.filter((x) => x.key !== p.key))}
                  >
                    Dismiss
                  </Button>
                </>
              ) : (
                <progress
                  value={p.progress}
                  max={100}
                  aria-label={`Uploading ${p.name}`}
                  className="h-1.5 w-32 accent-accent"
                />
              )}
            </li>
          ))}
        </ul>
      )}

      {photos.length > 0 && (
        <>
          <p className="text-sm text-text-secondary">
            {photos.length} {photos.length === 1 ? "photo" : "photos"}. They appear on
            the event page in this order.
          </p>
          <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {photos.map((photo, index) => {
              const name = `photo ${index + 1}`;
              return (
                <li
                  key={photo.id}
                  className="flex flex-col gap-3 rounded border border-border bg-surface p-3"
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-sm">
                    <CinematicImage
                      src={photo.url}
                      alt={photo.alt || photo.caption || `Event ${name}`}
                      fill
                      sizes="380px"
                      className="object-cover"
                    />
                  </div>
                  <Field
                    label="Caption"
                    value={photo.caption}
                    maxLength={200}
                    onChange={(caption) => update(photo.id, { caption })}
                  />
                  <Field
                    label="Description for screen readers"
                    value={photo.alt}
                    maxLength={200}
                    placeholder="What the photo shows"
                    onChange={(alt) => update(photo.id, { alt })}
                  />
                  <div className="flex flex-wrap items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Move ${name} earlier`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-surface-secondary disabled:opacity-35"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${name} later`}
                      disabled={index === photos.length - 1}
                      onClick={() => move(index, 1)}
                      className="inline-flex h-9 w-9 items-center justify-center rounded hover:bg-surface-secondary disabled:opacity-35"
                    >
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <label
                      className={cn(
                        "inline-flex min-h-[36px] items-center rounded px-2 text-sm font-semibold focus-within:ring-2 focus-within:ring-primary",
                        replacing ? "opacity-50" : "cursor-pointer hover:bg-surface-secondary"
                      )}
                    >
                      {replacing === photo.id ? "Replacing" : "Replace"}
                      <span className="sr-only"> {name}</span>
                      <input
                        type="file"
                        accept={IMAGE_ACCEPT}
                        disabled={replacing !== null}
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) void replace(photo, file);
                        }}
                      />
                    </label>
                    {coverUrl === photo.url ? (
                      <span className="px-2 text-sm text-text-muted">Cover photo</span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onUseAsCover(photo)}
                        className="min-h-[36px] rounded px-2 text-sm font-semibold hover:bg-surface-secondary"
                      >
                        Use as cover<span className="sr-only">: {name}</span>
                      </button>
                    )}
                    <span className="ml-auto">
                      <RemoveButton
                        label={name}
                        needsConfirm
                        onRemove={() => onUpdate((prev) => prev.filter((p) => p.id !== photo.id))}
                      />
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {picking && (
        <AdminMediaPicker
          onClose={() => setPicking(false)}
          onPick={(url) => {
            onUpdate((prev) => (prev.length < MAX_PHOTOS ? [...prev, newPhoto(url)] : prev));
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}
