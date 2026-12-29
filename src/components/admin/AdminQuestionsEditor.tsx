"use client";

import React from "react";
import { Field, RowsEditor, Toggle } from "@/components/admin/EditorFields";
import type { EventCustomField, EventCustomFieldType } from "@/lib/types/domain";

const TYPES: Array<{ value: EventCustomFieldType; label: string }> = [
  { value: "text", label: "Short answer" },
  { value: "textarea", label: "Long answer" },
  { value: "select", label: "Choose one from a list" },
  { value: "checkbox", label: "Yes / no tick box" },
  { value: "number", label: "Number" },
  { value: "url", label: "Link" },
];

/**
 * Extra questions on the registration form. The id never changes once a question exists: answers are
 * stored under it, so rewording a question keeps the answers people already gave.
 */
export function AdminQuestionsEditor({
  questions,
  onChange,
  errors,
}: {
  questions: EventCustomField[];
  onChange: (questions: EventCustomField[]) => void;
  errors: Record<string, string>;
}) {
  return (
    <RowsEditor
      rows={questions}
      onChange={onChange}
      itemName="Question"
      addLabel="Add a question"
      blank={() => ({
        id: `q_${crypto.randomUUID().slice(0, 8)}`,
        label: "",
        type: "text" as const,
        required: false,
        placeholder: "",
        options: [],
      })}
    >
      {(question, update, index) => (
        <>
          <Field
            label="Question"
            required
            value={question.label}
            maxLength={120}
            error={errors[`custom_fields.${index}.label`]}
            onChange={(label) => update({ label })}
          />
          <Field
            label="Kind of answer"
            value={question.type}
            options={TYPES}
            onChange={(type) => update({ type: type as EventCustomFieldType })}
          />
          {question.type === "select" && (
            <Field
              className="sm:col-span-2"
              label="Choices"
              required
              rows={3}
              hint="One choice per line."
              value={(question.options ?? []).join("\n")}
              error={errors[`custom_fields.${index}.options`]}
              onChange={(text) => update({ options: text.split("\n") })}
            />
          )}
          {question.type !== "select" && question.type !== "checkbox" && (
            <Field
              className="sm:col-span-2"
              label="Example answer (optional)"
              value={question.placeholder ?? ""}
              maxLength={160}
              onChange={(placeholder) => update({ placeholder })}
            />
          )}
          <Toggle
            label="An answer is required"
            checked={question.required}
            onChange={(required) => update({ required })}
          />
        </>
      )}
    </RowsEditor>
  );
}
