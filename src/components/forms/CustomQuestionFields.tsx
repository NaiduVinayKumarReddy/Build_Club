import React from "react";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import type { EventCustomField } from "@/lib/types/domain";

export type CustomResponses = Record<string, string | boolean>;

/** The extra questions an organiser added to an event. */
export function CustomQuestionFields({
  fields,
  values,
  errors,
  onChange,
}: {
  fields: EventCustomField[];
  values: CustomResponses;
  /** Keyed by question id. */
  errors: Record<string, string | undefined>;
  onChange: (id: string, value: string | boolean) => void;
}) {
  return fields.map((field) => {
    const inputId = `reg-custom-${field.id}`;
    const error = errors[field.id];

    if (field.type === "checkbox") {
      return (
        <div key={field.id} className="flex flex-col gap-gutter-xs">
          <label
            htmlFor={inputId}
            className="flex min-h-[44px] cursor-pointer items-start gap-gutter-sm py-gutter-sm font-body text-body-md text-on-surface"
          >
            <input
              id={inputId}
              type="checkbox"
              checked={values[field.id] === true}
              aria-invalid={error ? true : undefined}
              onChange={(e) => onChange(field.id, e.target.checked)}
              className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
            />
            <span>
              {field.label}
              {field.required && (
                <span className="text-error" aria-hidden="true">
                  {" "}
                  *
                </span>
              )}
            </span>
          </label>
          {error && (
            <p role="alert" className="font-body text-body-sm text-error">
              {error}
            </p>
          )}
        </div>
      );
    }

    const shared = {
      id: inputId,
      value: typeof values[field.id] === "string" ? String(values[field.id]) : "",
      required: field.required,
      "aria-invalid": error ? true : undefined,
      onChange: (
        e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
      ) => onChange(field.id, e.target.value),
      className: inputBaseClass,
    };
    return (
      <FieldWrapper
        key={field.id}
        label={field.label}
        htmlFor={inputId}
        required={field.required}
        error={error}
      >
        {field.type === "textarea" ? (
          <textarea {...shared} rows={3} maxLength={1000} placeholder={field.placeholder} />
        ) : field.type === "select" ? (
          <select {...shared}>
            <option value="">Select an option</option>
            {(field.options ?? []).map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        ) : (
          <input
            {...shared}
            type={field.type === "number" || field.type === "url" ? field.type : "text"}
            placeholder={field.placeholder}
          />
        )}
      </FieldWrapper>
    );
  });
}
