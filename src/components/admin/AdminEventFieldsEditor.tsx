"use client";

import React from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { inputBaseClass } from "@/components/ui/FormField";
import type { EventCustomField, EventCustomFieldType } from "@/lib/types/domain";
import { slugify } from "@/lib/utilities/cn";

type ScheduleItem = { time: string; title: string; detail: string };

export function AdminEventFieldsEditor({
  schedule,
  requirements,
  customFields,
  onChangeSchedule,
  onChangeRequirements,
  onChangeCustomFields,
}: {
  schedule: ScheduleItem[];
  requirements: string[];
  customFields: EventCustomField[];
  onChangeSchedule: (next: ScheduleItem[]) => void;
  onChangeRequirements: (next: string[]) => void;
  onChangeCustomFields: (next: EventCustomField[]) => void;
}) {
  return (
    <div className="flex flex-col gap-4 border-t border-border pt-3">
      {/* Custom Registration Form Fields */}
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <span className="font-mono text-[11px] font-bold uppercase text-accent-secondary">
              Custom Registration Form Fields ({customFields.length})
            </span>
            <p className="text-[11px] text-text-secondary">
              Standard fields (Name, Email, Roll Number auto-fetched, Team, Phone, Notes) are always
              included. Add extra event questions below.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                onChangeCustomFields([
                  ...customFields,
                  {
                    id: `portfolio_${Date.now().toString().slice(-4)}`,
                    label: "GitHub / Portfolio Link",
                    type: "url",
                    required: false,
                    placeholder: "https://github.com/username",
                    options: [],
                  },
                ])
              }
            >
              + Portfolio URL
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() =>
                onChangeCustomFields([
                  ...customFields,
                  {
                    id: `team_track_${Date.now().toString().slice(-4)}`,
                    label: "Preferred Track",
                    type: "select",
                    required: true,
                    placeholder: "",
                    options: ["Hardware & Robotics", "IoT & Embedded", "Software & AI"],
                  },
                ])
              }
            >
              + Track Select
            </Button>
            <Button
              type="button"
              variant="primary"
              size="sm"
              onClick={() => {
                const idx = customFields.length + 1;
                onChangeCustomFields([
                  ...customFields,
                  {
                    id: `field_${idx}_${Date.now().toString().slice(-4)}`,
                    label: "",
                    type: "text",
                    required: false,
                    placeholder: "",
                    options: [],
                  },
                ]);
              }}
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Field</span>
            </Button>
          </div>
        </div>

        {customFields.map((field, idx) => (
          <div
            key={field.id}
            className="flex flex-col gap-2 rounded-lg border border-border bg-surface p-3"
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-12">
              <input
                required
                placeholder="Question / Field Label"
                value={field.label}
                onChange={(e) => {
                  const next = [...customFields];
                  const nextLabel = e.target.value;
                  next[idx] = {
                    ...field,
                    label: nextLabel,
                    id: field.id.startsWith("field_")
                      ? slugify(nextLabel).replace(/-/g, "_") || field.id
                      : field.id,
                  };
                  onChangeCustomFields(next);
                }}
                className={`${inputBaseClass} sm:col-span-5`}
              />
              <select
                value={field.type}
                onChange={(e) => {
                  const next = [...customFields];
                  next[idx] = {
                    ...field,
                    type: e.target.value as EventCustomFieldType,
                  };
                  onChangeCustomFields(next);
                }}
                className={`${inputBaseClass} sm:col-span-3`}
              >
                <option value="text">Short Text</option>
                <option value="textarea">Long Text</option>
                <option value="select">Dropdown Select</option>
                <option value="checkbox">Yes/No Checkbox</option>
                <option value="number">Number</option>
                <option value="url">URL Link</option>
              </select>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-text-primary sm:col-span-3">
                <input
                  type="checkbox"
                  checked={field.required}
                  onChange={(e) => {
                    const next = [...customFields];
                    next[idx] = { ...field, required: e.target.checked };
                    onChangeCustomFields(next);
                  }}
                  className="h-4 w-4 rounded border-border accent-accent"
                />
                <span>Required</span>
              </label>
              <button
                type="button"
                aria-label="Remove custom field"
                onClick={() =>
                  onChangeCustomFields(customFields.filter((_, i) => i !== idx))
                }
                className="inline-flex items-center justify-center rounded border border-border p-1.5 text-status-error hover:bg-surface-secondary sm:col-span-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>

            {field.type === "select" ? (
              <input
                placeholder="Dropdown options (comma-separated, e.g. Track A, Track B)"
                value={(field.options ?? []).join(", ")}
                onChange={(e) => {
                  const next = [...customFields];
                  next[idx] = {
                    ...field,
                    options: e.target.value
                      .split(",")
                      .map((s) => s.trim())
                      .filter(Boolean),
                  };
                  onChangeCustomFields(next);
                }}
                className={inputBaseClass}
              />
            ) : (
              field.type !== "checkbox" && (
                <input
                  placeholder="Placeholder / hint (optional)"
                  value={field.placeholder ?? ""}
                  onChange={(e) => {
                    const next = [...customFields];
                    next[idx] = { ...field, placeholder: e.target.value };
                    onChangeCustomFields(next);
                  }}
                  className={inputBaseClass}
                />
              )
            )}
          </div>
        ))}
      </div>

      {/* Required Info / What to Bring */}
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase text-accent-secondary">
            Required Info &amp; Prerequisites ({requirements.length})
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => onChangeRequirements([...requirements, ""])}
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Requirement</span>
          </Button>
        </div>

        {requirements.map((reqText, idx) => (
          <div key={idx} className="flex gap-2">
            <input
              required
              placeholder="e.g. Bring a laptop with VS Code installed"
              value={reqText}
              onChange={(e) => {
                const next = [...requirements];
                next[idx] = e.target.value;
                onChangeRequirements(next);
              }}
              className={inputBaseClass}
            />
            <button
              type="button"
              aria-label="Remove requirement"
              onClick={() =>
                onChangeRequirements(requirements.filter((_, i) => i !== idx))
              }
              className="inline-flex shrink-0 items-center justify-center rounded border border-border px-2.5 text-status-error hover:bg-surface"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Schedule Builder */}
      <div className="flex flex-col gap-2 rounded-xl border border-border bg-surface-secondary p-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[11px] font-bold uppercase text-accent-secondary">
            Event Schedule ({schedule.length})
          </span>
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() =>
              onChangeSchedule([...schedule, { time: "", title: "", detail: "" }])
            }
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Slot</span>
          </Button>
        </div>

        {schedule.map((slot, idx) => (
          <div
            key={idx}
            className="grid grid-cols-1 gap-2 rounded-lg border border-border bg-surface p-2.5 sm:grid-cols-12"
          >
            <input
              required
              placeholder="Time (e.g. 10:00 AM)"
              value={slot.time}
              onChange={(e) => {
                const next = [...schedule];
                next[idx] = { ...slot, time: e.target.value };
                onChangeSchedule(next);
              }}
              className={`${inputBaseClass} sm:col-span-3`}
            />
            <input
              required
              placeholder="Session Title"
              value={slot.title}
              onChange={(e) => {
                const next = [...schedule];
                next[idx] = { ...slot, title: e.target.value };
                onChangeSchedule(next);
              }}
              className={`${inputBaseClass} sm:col-span-4`}
            />
            <input
              placeholder="Detail"
              value={slot.detail}
              onChange={(e) => {
                const next = [...schedule];
                next[idx] = { ...slot, detail: e.target.value };
                onChangeSchedule(next);
              }}
              className={`${inputBaseClass} sm:col-span-4`}
            />
            <button
              type="button"
              aria-label="Remove schedule slot"
              onClick={() => onChangeSchedule(schedule.filter((_, i) => i !== idx))}
              className="inline-flex items-center justify-center rounded border border-border p-1.5 text-status-error hover:bg-surface-secondary sm:col-span-1"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
