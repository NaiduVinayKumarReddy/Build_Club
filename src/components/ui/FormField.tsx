import React from "react";

interface FieldWrapperProps {
  label: string;
  htmlFor: string;
  hint?: string;
  error?: string;
  required?: boolean;
  optional?: boolean;
  children: React.ReactNode;
}

export function FieldWrapper({
  label,
  htmlFor,
  hint,
  error,
  required,
  optional,
  children,
}: FieldWrapperProps) {
  return (
    <div className="flex flex-col gap-gutter-xs">
      <label htmlFor={htmlFor} className="font-label text-label-lg text-on-surface">
        {label}
        {required && (
          <span className="text-error" aria-hidden="true">
            {" "}
            *
          </span>
        )}
        {optional && <span className="font-body text-body-sm text-outline"> (Optional)</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="font-body text-body-sm text-error">
          {error}
        </p>
      ) : hint ? (
        <p className="font-body text-body-sm text-outline">{hint}</p>
      ) : null}
    </div>
  );
}

export const inputBaseClass =
  "w-full min-h-[44px] px-gutter-md py-gutter-sm rounded-sm border border-soft-border bg-surface font-body text-body-md text-on-surface placeholder:text-outline transition-colors duration-state-change ease-state-change focus:border-primary focus:outline-none focus:ring-2 focus:ring-mist-mint aria-invalid:border-error";
