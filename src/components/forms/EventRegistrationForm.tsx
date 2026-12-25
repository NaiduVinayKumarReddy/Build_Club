"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { eventRegistrationSchema } from "@/lib/validations/schemas";
import type {
  EventCustomField,
  EventRegistration,
  EventRegistrationStatus,
} from "@/lib/types/domain";

interface EventRegistrationFormProps {
  eventId: string;
  eventTitle: string;
  registrationStatus: EventRegistrationStatus;
  customFields?: EventCustomField[];
}

export function EventRegistrationForm({
  eventId,
  eventTitle,
  registrationStatus,
  customFields = [],
}: EventRegistrationFormProps) {
  const { user, loading } = useAuth();
  const [fullName, setFullName] = useState<string | null>(null);
  const [rollNumber, setRollNumber] = useState<string | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [yearOfStudy, setYearOfStudy] = useState<string | null>(null);
  const [phone, setPhone] = useState("");
  const [teamName, setTeamName] = useState("");
  const [notes, setNotes] = useState("");
  const [customResponses, setCustomResponses] = useState<
    Record<string, string | boolean>
  >({});

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successData, setSuccessData] = useState<{
    registration: EventRegistration;
    mode: "mongodb" | "supabase" | "demo";
  } | null>(null);

  const effectiveFullName = fullName ?? user?.name ?? "";
  const effectiveRollNumber = rollNumber ?? user?.rollNumber ?? "";
  const effectiveBranch = branch ?? user?.branch ?? "CSE";
  const effectiveYearOfStudy = yearOfStudy ?? user?.yearOfStudy ?? "2nd Year";

  const isClosed = registrationStatus === "full" || registrationStatus === "closed";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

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
      roll_number: effectiveRollNumber,
      branch: effectiveBranch,
      year_of_study: effectiveYearOfStudy,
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
      setSuccessData({ registration: json.registration, mode: json.mode });
    } catch {
      setErrorMsg("Network error while submitting registration. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (isClosed) {
    return (
      <div className="rounded-2xl border border-border bg-surface-secondary p-6">
        <p className="font-mono text-xs uppercase tracking-wider text-status-error">
          REGISTRATION CLOSED
        </p>
        <h3 className="mt-1 font-display text-lg font-bold text-text-primary">
          Workbench slots for {eventTitle} are full.
        </h3>
        <p className="mt-2 text-sm text-text-secondary">
          Keep an eye on Announcements or join BUILD CLUB to get notified when the next
          studio session opens.
        </p>
      </div>
    );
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
    return (
      <LoginRequiredGate
        title={`Sign in to register for ${eventTitle}`}
        description="Event slots are verified using your @vishnu.edu.in Google account. Your profile details will auto-fill once signed in."
        nextHash="#register"
      />
    );
  }

  if (successData) {
    return (
      <div
        role="status"
        className="flex flex-col gap-3 rounded-2xl border border-status-success bg-surface p-6"
      >
        <div className="flex items-center gap-2 text-status-success">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
          <span className="font-mono text-xs font-semibold uppercase tracking-wider">
            {successData.registration.status === "waitlisted"
              ? "ADDED TO WAITLIST"
              : "REGISTRATION CONFIRMED"}
          </span>
        </div>
        <h3 className="font-display text-xl font-bold text-text-primary">
          Slot reserved for {successData.registration.full_name}
        </h3>
        <p className="text-sm text-text-secondary">
          Reference ID:{" "}
          <span className="font-mono text-text-primary">{successData.registration.id}</span> ·
          Roll Number:{" "}
          <span className="font-mono text-text-primary">
            {successData.registration.roll_number}
          </span>
        </p>
        <div className="pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setSuccessData(null);
              setPhone("");
              setTeamName("");
              setNotes("");
              setCustomResponses({});
            }}
          >
            Done
          </Button>
        </div>
      </div>
    );
  }

  return (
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
          label="Verified College Email"
          htmlFor="reg-email"
          required
          hint="Linked to your signed-in Google account."
          error={fieldErrors.email}
        >
          <input
            id="reg-email"
            type="email"
            required
            readOnly
            value={user.email}
            className={`${inputBaseClass} opacity-80`}
          />
        </FieldWrapper>

        <FieldWrapper
          label="Roll Number"
          htmlFor="reg-roll"
          required
          error={fieldErrors.roll_number}
        >
          <input
            id="reg-roll"
            type="text"
            required
            value={effectiveRollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g. 23PA1A0501"
            className={inputBaseClass}
          />
        </FieldWrapper>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldWrapper label="Branch" htmlFor="reg-branch" required error={fieldErrors.branch}>
          <select
            id="reg-branch"
            value={effectiveBranch}
            onChange={(e) => setBranch(e.target.value)}
            className={inputBaseClass}
          >
            <option value="CSE">CSE</option>
            <option value="ECE">ECE</option>
            <option value="EEE">EEE</option>
            <option value="IT">IT</option>
            <option value="MECH">MECH</option>
            <option value="CIVIL">CIVIL</option>
            <option value="AI&DS">AI &amp; DS</option>
            <option value="AIML">AI &amp; ML</option>
            <option value="CSBS">CSBS</option>
          </select>
        </FieldWrapper>

        <FieldWrapper
          label="Year of Study"
          htmlFor="reg-year"
          required
          error={fieldErrors.year_of_study}
        >
          <select
            id="reg-year"
            value={effectiveYearOfStudy}
            onChange={(e) => setYearOfStudy(e.target.value)}
            className={inputBaseClass}
          >
            <option value="1st Year">1st Year</option>
            <option value="2nd Year">2nd Year</option>
            <option value="3rd Year">3rd Year</option>
            <option value="4th Year">4th Year</option>
          </select>
        </FieldWrapper>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldWrapper label="Team Name (Optional)" htmlFor="reg-team" error={fieldErrors.team_name}>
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
                className="flex items-start gap-2.5 rounded-lg border border-border bg-surface-secondary px-3.5 py-2.5 text-sm text-text-primary cursor-pointer"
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
                type={field.type === "number" ? "number" : field.type === "url" ? "url" : "text"}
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
          <span>Confirm Event Registration</span>
        )}
      </Button>
    </form>
  );
}
