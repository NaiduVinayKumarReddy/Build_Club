"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { eventRegistrationSchema } from "@/lib/validations/schemas";
import type { EventRegistration, EventRegistrationStatus } from "@/lib/types/domain";

interface EventRegistrationFormProps {
  eventId: string;
  eventTitle: string;
  registrationStatus: EventRegistrationStatus;
}

export function EventRegistrationForm({
  eventId,
  eventTitle,
  registrationStatus,
}: EventRegistrationFormProps) {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [branch, setBranch] = useState("CSE");
  const [yearOfStudy, setYearOfStudy] = useState("2nd Year");
  const [phone, setPhone] = useState("");
  const [teamName, setTeamName] = useState("");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [successData, setSuccessData] = useState<{
    registration: EventRegistration;
    mode: "supabase" | "demo";
  } | null>(null);

  const isClosed = registrationStatus === "full" || registrationStatus === "closed";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const payload = {
      event_id: eventId,
      full_name: fullName,
      email,
      roll_number: rollNumber,
      branch,
      year_of_study: yearOfStudy,
      phone,
      team_name: teamName,
      notes,
    };

    const parsed = eventRegistrationSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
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

  if (successData) {
    return (
      <div
        role="status"
        className="rounded-2xl border border-status-success bg-surface p-6 flex flex-col gap-3"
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
        {successData.mode === "demo" && process.env.NODE_ENV !== "production" && (
          <p className="rounded-lg border border-border bg-surface-secondary px-3 py-2 font-mono text-[11px] text-text-secondary">
            DEMO MODE: Stored in local development store because Supabase credentials are not
            configured.
          </p>
        )}
        <div className="pt-2">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => {
              setSuccessData(null);
              setFullName("");
              setEmail("");
              setRollNumber("");
              setPhone("");
              setTeamName("");
              setNotes("");
            }}
          >
            Register another teammate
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
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="Your full name"
          className={inputBaseClass}
        />
      </FieldWrapper>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldWrapper
          label="College Email"
          htmlFor="reg-email"
          required
          hint="Use your @vishnu.edu.in address if available."
          error={fieldErrors.email}
        >
          <input
            id="reg-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="student@vishnu.edu.in"
            className={inputBaseClass}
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
            value={rollNumber}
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
            value={branch}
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
            value={yearOfStudy}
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
