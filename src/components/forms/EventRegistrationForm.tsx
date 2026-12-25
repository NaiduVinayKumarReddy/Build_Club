"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { eventRegistrationSchema } from "@/lib/validations/schemas";
import type {
  EventCustomField,
  EventRegistration,
  EventRegistrationStatus,
  RegistrationApprovalStatus,
} from "@/lib/types/domain";
import { formatDateShort } from "@/lib/utilities/cn";

interface EventRegistrationFormProps {
  eventId: string;
  eventTitle: string;
  registrationStatus: EventRegistrationStatus;
  customFields?: EventCustomField[];
  existingRegistration?: EventRegistration | null;
}

const REG_STATUS_LABELS: Record<
  RegistrationApprovalStatus,
  { label: string; variant: "success" | "warning" | "error" | "secondary" }
> = {
  pending: { label: "Pending Review (Waiting Approval)", variant: "warning" },
  waitlisted: { label: "Waitlisted", variant: "warning" },
  confirmed: { label: "Confirmed", variant: "success" },
  cancelled: { label: "Cancelled", variant: "error" },
};

export function EventRegistrationForm({
  eventId,
  eventTitle,
  registrationStatus,
  customFields = [],
  existingRegistration = null,
}: EventRegistrationFormProps) {
  const { user, loading } = useAuth();
  const [savedRecord, setSavedRecord] = useState<EventRegistration | null>(
    existingRegistration
  );
  const [wasReplaced, setWasReplaced] = useState(false);

  const [fullName, setFullName] = useState<string | null>(
    existingRegistration?.full_name ?? null
  );
  const [phone, setPhone] = useState(existingRegistration?.phone ?? "");
  const [teamName, setTeamName] = useState(existingRegistration?.team_name ?? "");
  const [notes, setNotes] = useState(existingRegistration?.notes ?? "");
  const [customResponses, setCustomResponses] = useState<
    Record<string, string | boolean>
  >(existingRegistration?.custom_responses ?? {});

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [justSubmitted, setJustSubmitted] = useState(false);

  const effectiveFullName = fullName ?? user?.name ?? "";
  const effectiveRollNumber =
    user?.rollNumber ||
    (user?.email ? user.email.split("@")[0].toUpperCase() : "") ||
    savedRecord?.roll_number ||
    "";

  const isClosed = registrationStatus === "full" || registrationStatus === "closed";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});
    setJustSubmitted(false);

    const nextErrors: Record<string, string> = {};
    for (const field of customFields) {
      const val = customResponses[field.id];
      if (field.type === "checkbox") {
        if (field.required && val !== true) {
          nextErrors[`custom_${field.id}`] = `Please check "${field.label}".`;
        }
      } else {
        const str = typeof val === "string" ? val.trim() : "";
        if (field.required && !str) {
          nextErrors[`custom_${field.id}`] = `${field.label} is required.`;
        } else if (str && field.type === "url" && !/^https?:\/\/\S+$/i.test(str)) {
          nextErrors[`custom_${field.id}`] = "Enter a valid https:// or http:// URL.";
        }
      }
    }

    const payload = {
      event_id: eventId,
      full_name: effectiveFullName,
      email: user?.email || "",
      phone,
      team_name: teamName,
      notes,
      custom_responses: customResponses,
    };

    const parsed = eventRegistrationSchema.safeParse(payload);
    if (!parsed.success) {
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
    }

    if (Object.keys(nextErrors).length > 0 || !parsed.success) {
      setFieldErrors(nextErrors);
      setErrorMsg("Please correct the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/registrations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Unable to complete registration.");
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        return;
      }
      setSavedRecord(json.registration);
      setWasReplaced(Boolean(json.replaced));
      setJustSubmitted(true);
    } catch {
      setErrorMsg("Network error while submitting registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-secondary p-5 text-sm text-text-secondary">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Checking your @vishnu.edu.in session...</span>
      </div>
    );
  }

  if (!user) {
    if (isClosed) {
      return (
        <div className="rounded-2xl border border-border bg-surface-secondary p-6">
          <p className="font-mono text-xs uppercase tracking-wider text-status-error">
            REGISTRATION CLOSED
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-text-primary">
            Workbench slots for {eventTitle} are closed.
          </h3>
          <p className="mt-2 text-xs text-text-secondary">
            Already registered?{" "}
            <a href="/api/auth/google" className="text-accent-text underline">
              Sign in with your @vishnu.edu.in Google account
            </a>{" "}
            to check your status.
          </p>
        </div>
      );
    }

    return (
      <LoginRequiredGate
        title={`Sign in to register for ${eventTitle}`}
        description="Event slots are verified using your @vishnu.edu.in Google account. Your roll number and details are linked automatically."
        nextHash="#register"
      />
    );
  }

  const statusMeta = savedRecord ? REG_STATUS_LABELS[savedRecord.status] : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Live Existing Registration Status Card */}
      {savedRecord && statusMeta && (
        <div
          role="status"
          data-testid="registration-status-banner"
          className="flex flex-col gap-2.5 rounded-2xl border border-border-strong bg-surface-secondary p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {savedRecord.status === "confirmed" ? (
                <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4 text-status-warning" aria-hidden="true" />
              )}
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                YOUR REGISTRATION STATUS
              </span>
            </div>
            <Badge variant={statusMeta.variant} mono>
              {statusMeta.label}
            </Badge>
          </div>

          <p className="text-sm text-text-primary">
            {justSubmitted
              ? wasReplaced
                ? "Your previous registration has been replaced with your updated details and placed in pending review."
                : "Registration submitted! Your application is currently waiting for coordinator approval."
              : `Logged under Roll Number ${savedRecord.roll_number} (${formatDateShort(
                  savedRecord.updated_at || savedRecord.created_at
                )}). Resubmitting below replaces this entry cleanly with no duplicates.`}
          </p>
          <p className="font-mono text-[11px] text-text-muted">
            Reference ID: {savedRecord.id}
          </p>
        </div>
      )}

      {isClosed ? (
        <div className="rounded-2xl border border-border bg-surface-secondary p-6">
          <p className="font-mono text-xs uppercase tracking-wider text-status-error">
            REGISTRATION CLOSED
          </p>
          <h3 className="mt-1 font-display text-lg font-bold text-text-primary">
            Workbench slots for {eventTitle} are closed.
          </h3>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-status-error bg-surface-secondary p-3.5 text-sm text-status-error"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-surface-secondary px-4 py-3 sm:grid-cols-2">
            <div>
              <span className="block font-mono text-[10px] uppercase text-text-muted">
                Verified Email
              </span>
              <span className="text-xs font-medium text-text-primary break-all">
                {user.email}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[10px] uppercase text-text-muted">
                Roll Number (Auto-Fetched)
              </span>
              <span className="font-mono text-xs font-bold text-accent-text">
                {effectiveRollNumber}
              </span>
            </div>
          </div>

          <FieldWrapper
            label="Full Name"
            htmlFor="reg-name"
            required
            error={fieldErrors.full_name}
          >
            <input
              id="reg-name"
              type="text"
              required
              value={effectiveFullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Your full name"
              className={inputBaseClass}
            />
          </FieldWrapper>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FieldWrapper
              label="Team Name (Optional)"
              htmlFor="reg-team"
              error={fieldErrors.team_name}
            >
              <input
                id="reg-team"
                type="text"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                placeholder="Solo or squad name"
                className={inputBaseClass}
              />
            </FieldWrapper>

            <FieldWrapper label="Phone (Optional)" htmlFor="reg-phone" error={fieldErrors.phone}>
              <input
                id="reg-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional contact number"
                className={inputBaseClass}
              />
            </FieldWrapper>
          </div>

          {customFields.map((field) => {
            const val = customResponses[field.id];
            const inputId = `reg-custom-${field.id}`;
            const err = fieldErrors[`custom_${field.id}`];

            if (field.type === "checkbox") {
              return (
                <div key={field.id} className="flex flex-col gap-1">
                  <label
                    htmlFor={inputId}
                    className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary"
                  >
                    <input
                      id={inputId}
                      type="checkbox"
                      checked={val === true}
                      onChange={(e) =>
                        setCustomResponses((prev) => ({
                          ...prev,
                          [field.id]: e.target.checked,
                        }))
                      }
                      className="mt-0.5 h-4 w-4 rounded border-border accent-accent"
                    />
                    <span>
                      {field.label}
                      {field.required && <span className="text-accent-text"> *</span>}
                    </span>
                  </label>
                  {err && <span className="text-xs font-medium text-status-error">{err}</span>}
                </div>
              );
            }

            return (
              <FieldWrapper
                key={field.id}
                label={field.label}
                htmlFor={inputId}
                required={field.required}
                error={err}
              >
                {field.type === "textarea" ? (
                  <textarea
                    id={inputId}
                    rows={3}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) =>
                      setCustomResponses((prev) => ({
                        ...prev,
                        [field.id]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder || ""}
                    className={inputBaseClass}
                  />
                ) : field.type === "select" ? (
                  <select
                    id={inputId}
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) =>
                      setCustomResponses((prev) => ({
                        ...prev,
                        [field.id]: e.target.value,
                      }))
                    }
                    className={inputBaseClass}
                  >
                    <option value="">Select an option</option>
                    {(field.options ?? []).map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={inputId}
                    type={
                      field.type === "number" ? "number" : field.type === "url" ? "url" : "text"
                    }
                    value={typeof val === "string" ? val : ""}
                    onChange={(e) =>
                      setCustomResponses((prev) => ({
                        ...prev,
                        [field.id]: e.target.value,
                      }))
                    }
                    placeholder={field.placeholder || ""}
                    className={inputBaseClass}
                  />
                )}
              </FieldWrapper>
            );
          })}

          <FieldWrapper
            label="What do you plan to bring or explore? (Optional)"
            htmlFor="reg-notes"
            error={fieldErrors.notes}
          >
            <textarea
              id="reg-notes"
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Hardware kit needs, project idea, or workshop questions..."
              className={inputBaseClass}
            />
          </FieldWrapper>

          <Button type="submit" variant="primary" size="lg" disabled={submitting} className="mt-1">
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>Submitting Registration...</span>
              </>
            ) : (
              <span>
                {savedRecord ? "Update / Replace Registration" : "Submit Event Registration"}
              </span>
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
