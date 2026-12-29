"use client";

import React, { useEffect, useRef, useState } from "react";
import { CheckCircle2, ImageUp } from "lucide-react";
import { Button, buttonClass } from "@/components/ui/Button";
import { cn } from "@/lib/utilities/cn";
import { postFile } from "@/lib/utilities/upload-image";

export interface ProofFile {
  id: string;
  file_name: string;
  size_bytes: number;
}

const ACCEPT = "image/png,image/jpeg,image/webp";
const MAX_BYTES = 5 * 1024 * 1024;

export const formatFileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

/** One private screenshot: choose or drop it, see it, replace it or take it away. */
export function PaymentProofInput({
  eventId,
  value,
  onChange,
  onBusyChange,
  error: fieldError,
}: {
  eventId: string;
  value: ProofFile | null;
  onChange: (proof: ProofFile | null) => void;
  onBusyChange: (busy: boolean) => void;
  error?: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [upload, setUpload] = useState<{ name: string; progress: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // The local copy shows at once. After a reload the stored one is used
  const [local, setLocal] = useState<{ id: string; url: string } | null>(null);
  const message = error ?? fieldError;

  useEffect(() => {
    if (local) return () => URL.revokeObjectURL(local.url);
  }, [local]);

  async function send(file: File) {
    if (upload) return;
    if (!ACCEPT.split(",").includes(file.type)) {
      setError("Upload a PNG, JPG or WebP screenshot.");
      return;
    }
    if (file.size > MAX_BYTES) {
      setError("The screenshot must be 5 MB or smaller.");
      return;
    }
    setError(null);
    setUpload({ name: file.name, progress: 0 });
    onBusyChange(true);
    try {
      const form = new FormData();
      form.append("event_id", eventId);
      form.append("file", file);
      const { proof } = await postFile<{ proof: ProofFile }>(
        "/api/registrations/payment-proof",
        form,
        (progress) => setUpload({ name: file.name, progress })
      );
      setLocal({ id: proof.id, url: URL.createObjectURL(file) });
      onChange({ ...proof, file_name: file.name, size_bytes: file.size });
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setUpload(null);
      onBusyChange(false);
    }
  }

  const preview =
    value && (local?.id === value.id ? local.url : `/api/registrations/payment-proof/${value.id}`);

  return (
    <div role="group" aria-labelledby="proof-label" className="flex flex-col gap-gutter-xs">
      <span id="proof-label" className="font-label text-label-lg text-on-surface">
        Payment screenshot
        <span className="text-error" aria-hidden="true">
          {" "}
          *
        </span>
      </span>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          const file = e.dataTransfer.files[0];
          if (file) void send(file);
        }}
        className={cn(
          "rounded-sm border border-dashed p-gutter-md transition-colors duration-state-change",
          dragging
            ? "border-primary bg-mist-mint"
            : message
              ? "border-error"
              : "border-border-strong bg-surface"
        )}
      >
        <input
          ref={fileRef}
          type="file"
          accept={ACCEPT}
          tabIndex={-1}
          aria-label="Payment screenshot file"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void send(file);
          }}
        />
        {upload ? (
          <div role="status" className="flex flex-col gap-gutter-sm font-body text-body-sm">
            <span className="truncate text-on-surface">Uploading {upload.name}</span>
            <progress
              value={upload.progress}
              max={100}
              aria-label="Upload progress"
              className="h-1.5 w-full accent-secondary"
            />
          </div>
        ) : value && preview ? (
          <div className="flex flex-col gap-gutter-md sm:flex-row sm:items-start">
            {/* Private file: it must not pass through the public image optimizer */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview}
              alt="Your payment screenshot"
              className="h-40 w-full rounded-sm border border-soft-border bg-surface-container-low object-contain sm:w-32"
            />
            <div className="flex min-w-0 flex-col gap-gutter-sm">
              <p
                role="status"
                className="flex items-center gap-gutter-xs font-label text-label-lg text-secondary"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                Screenshot uploaded
              </p>
              <p className="font-body text-body-sm break-all text-on-surface-variant">
                {value.file_name}
                {value.size_bytes > 0 && `, ${formatFileSize(value.size_bytes)}`}
              </p>
              <div className="flex flex-wrap gap-gutter-sm">
                <Button
                  type="button"
                  variant="tertiary"
                  onClick={() => fileRef.current?.click()}
                >
                  Replace
                </Button>
                <Button type="button" variant="ghost" onClick={() => onChange(null)}>
                  Remove
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-start gap-gutter-sm">
            <button
              type="button"
              aria-describedby="proof-note"
              onClick={() => fileRef.current?.click()}
              className={buttonClass("secondary")}
            >
              <ImageUp className="h-4 w-4" aria-hidden="true" />
              Choose screenshot
            </button>
            <p className="font-body text-body-sm text-outline">
              Or drop it here. PNG, JPG or WebP, up to 5 MB.
            </p>
          </div>
        )}
      </div>
      <p
        id="proof-note"
        role={message ? "alert" : undefined}
        className={cn("font-body text-body-sm", message ? "text-error" : "text-outline")}
      >
        {message ?? "Only the club team that checks payments can see this."}
      </p>
    </div>
  );
}
