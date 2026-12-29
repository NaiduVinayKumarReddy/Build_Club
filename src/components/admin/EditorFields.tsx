"use client";

import React, { useId, useState } from "react";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import { cn } from "@/lib/utilities/cn";

interface FieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  hint?: string;
  error?: string;
  required?: boolean;
  placeholder?: string;
  maxLength?: number;
  type?: "text" | "url" | "number" | "datetime-local";
  rows?: number;
  options?: ReadonlyArray<{ value: string; label: string }>;
  className?: string;
}

/** Label, control, hint, error and (for long limits) a character count. */
export function Field({
  label,
  value,
  onChange,
  hint,
  error,
  required,
  placeholder,
  maxLength,
  type = "text",
  rows,
  options,
  className,
}: FieldProps) {
  const id = useId();
  const nearLimit = maxLength !== undefined && value.length > maxLength * 0.8;
  const described = error ? `${id}-error` : hint || nearLimit ? `${id}-hint` : undefined;
  const shared = {
    id,
    value,
    required,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": described,
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      onChange(e.target.value),
    className: inputBaseClass,
  };

  return (
    <div className={cn("flex min-w-0 flex-col gap-1", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-text-primary">
        {label}
        {required && (
          <span className="text-status-error" aria-hidden="true">
            {" "}
            *
          </span>
        )}
      </label>
      {options ? (
        <select {...shared}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : rows ? (
        <textarea {...shared} rows={rows} placeholder={placeholder} maxLength={maxLength} />
      ) : (
        <input
          {...shared}
          type={type}
          min={type === "number" ? 1 : undefined}
          placeholder={placeholder}
          maxLength={maxLength}
        />
      )}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-status-error">
          {error}
        </p>
      ) : hint || nearLimit ? (
        <p id={`${id}-hint`} className="text-sm text-text-muted">
          {hint}
          {nearLimit && ` ${value.length} of ${maxLength} characters.`}
        </p>
      ) : null}
    </div>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="flex items-start gap-3">
      <input
        id={id}
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        aria-describedby={hint ? `${id}-hint` : undefined}
        className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
      />
      <div>
        <label htmlFor={id} className="text-sm font-semibold text-text-primary">
          {label}
        </label>
        {hint && (
          <p id={`${id}-hint`} className="text-sm text-text-muted">
            {hint}
          </p>
        )}
      </div>
    </div>
  );
}

export function moveItem<T>(items: T[], from: number, to: number): T[] {
  if (to < 0 || to >= items.length) return items;
  const next = [...items];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** A remove button that asks once more before throwing away something already filled in. */
export function RemoveButton({
  label,
  needsConfirm,
  onRemove,
}: {
  label: string;
  needsConfirm: boolean;
  onRemove: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <button
      type="button"
      onBlur={() => setAsking(false)}
      onClick={() => (needsConfirm && !asking ? setAsking(true) : onRemove())}
      className="inline-flex min-h-[36px] items-center gap-1.5 rounded px-2 text-sm font-semibold text-status-error hover:bg-surface-secondary"
    >
      <Trash2 className="h-4 w-4" aria-hidden="true" />
      {asking ? "Click again to remove" : "Remove"}
      <span className="sr-only"> {label}</span>
    </button>
  );
}

const moveButton =
  "inline-flex h-9 w-9 items-center justify-center rounded text-text-secondary hover:bg-surface-secondary disabled:opacity-35";

/** Repeating entries (speakers, sessions, links…) that can be added, reordered and removed. */
export function RowsEditor<T extends object>({
  rows,
  onChange,
  blank,
  itemName,
  addLabel,
  children,
}: {
  rows: T[];
  onChange: (rows: T[]) => void;
  blank: () => T;
  itemName: string;
  addLabel: string;
  children: (row: T, update: (patch: Partial<T>) => void, index: number) => React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row, index) => {
        const name = `${itemName} ${index + 1}`;
        return (
          <fieldset key={index} className="rounded border border-border bg-surface p-4">
            <legend className="sr-only">{name}</legend>
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-text-secondary" aria-hidden="true">
                {name}
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label={`Move ${name} up`}
                  disabled={index === 0}
                  onClick={() => onChange(moveItem(rows, index, index - 1))}
                  className={moveButton}
                >
                  <ArrowUp className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${name} down`}
                  disabled={index === rows.length - 1}
                  onClick={() => onChange(moveItem(rows, index, index + 1))}
                  className={moveButton}
                >
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>
                <RemoveButton
                  label={name}
                  needsConfirm={JSON.stringify(row) !== JSON.stringify(blank())}
                  onRemove={() => onChange(rows.filter((_, i) => i !== index))}
                />
              </span>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {children(
                row,
                (patch) => onChange(rows.map((r, i) => (i === index ? { ...r, ...patch } : r))),
                index
              )}
            </div>
          </fieldset>
        );
      })}
      <Button
        type="button"
        variant="secondary"
        size="sm"
        className="w-fit"
        onClick={() => onChange([...rows, blank()])}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        <span>{addLabel}</span>
      </Button>
    </div>
  );
}
