"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Clock, Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { triggerForgeSparkBurst } from "@/components/cinematic/AmbientAtelierCanvas";
import { membershipApplicationSchema } from "@/lib/validations/schemas";
import type {
  MembershipApplication,
  MembershipApplicationStatus,
} from "@/lib/types/domain";
import { formatDateShort } from "@/lib/utilities/cn";

const APP_STATUS_LABELS: Record<
  MembershipApplicationStatus,
  { label: string; variant: "success" | "warning" | "error" | "secondary" }
> = {
  pending: { label: "Pending Review (Waiting Approval)", variant: "warning" },
  shortlisted: { label: "Shortlisted", variant: "secondary" },
  accepted: { label: "Accepted", variant: "success" },
  declined: { label: "Declined", variant: "error" },
};

export function MembershipForm({
  membershipOpen,
  existingApplication = null,
}: {
  membershipOpen: boolean;
  existingApplication?: MembershipApplication | null;
}) {
  const { user, loading } = useAuth();
  const [savedApp, setSavedApp] = useState<MembershipApplication | null>(
    existingApplication
  );
  const [wasReplaced, setWasReplaced] = useState(false);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const [fullName, setFullName] = useState<string | null>(
    existingApplication?.full_name ?? null
  );
  const [primaryTrack, setPrimaryTrack] = useState(
    existingApplication?.primary_track ?? "Hardware & Robotics"
  );
  const [skillsOrTools, setSkillsOrTools] = useState(
    existingApplication?.skills_or_tools ?? ""
  );
  const [whyJoin, setWhyJoin] = useState(existingApplication?.why_join ?? "");
  const [portfolioUrl, setPortfolioUrl] = useState<string | null>(
    existingApplication?.portfolio_url ?? null
  );

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const effectiveFullName = fullName ?? user?.name ?? "";
  const effectiveRollNumber =
    user?.rollNumber ||
    (user?.email ? user.email.split("@")[0].toUpperCase() : "") ||
    savedApp?.roll_number ||
    "";
  const effectivePortfolioUrl = portfolioUrl ?? user?.linkedinUrl ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});
    setJustSubmitted(false);

    const payload = {
      full_name: effectiveFullName,
      email: user?.email || "",
      primary_track: primaryTrack,
      skills_or_tools: skillsOrTools,
      why_join: whyJoin,
      portfolio_url: effectivePortfolioUrl,
    };

    const parsed = membershipApplicationSchema.safeParse(payload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setErrorMsg("Please check your application details.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Unable to submit membership application.");
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        return;
      }
      triggerForgeSparkBurst(0.85);
      setSavedApp(json.application);
      setWasReplaced(Boolean(json.replaced));
      setJustSubmitted(true);
    } catch {
      setErrorMsg("Network error while submitting application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!membershipOpen && !savedApp) {
    return (
      <div className="glass-metal rounded-2xl p-5 sm:p-6">
        <span className="font-mono text-xs uppercase text-status-warning">
          APPLICATIONS STOPPED
        </span>
        <h3 className="mt-1 font-display text-xl font-bold text-text-primary">
          Applications are closed right now.
        </h3>
        <p className="mt-2 text-sm text-text-secondary">
          Become a Member intake is currently paused by BUILD CLUB coordinators. You can still attend open events or reach out via Contact.
        </p>
      </div>
    );
  }

  if (loading && !savedApp) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-border bg-surface-secondary p-5 text-sm text-text-secondary">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span>Checking your @vishnu.edu.in session...</span>
      </div>
    );
  }

  if (!user && !savedApp) {
    return (
      <LoginRequiredGate
        title="Sign in to submit your BUILD CLUB application"
        description="Membership applications require an active @vishnu.edu.in Google sign-in. Your roll number is fetched automatically from your email."
      />
    );
  }

  const statusMeta = savedApp ? APP_STATUS_LABELS[savedApp.status] : null;

  return (
    <div className="flex flex-col gap-5">
      {savedApp && statusMeta && (
        <div
          role="status"
          data-testid="application-status-banner"
          className="flex flex-col gap-2.5 rounded-2xl border border-border-strong bg-surface-secondary p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {savedApp.status === "accepted" ? (
                <CheckCircle2 className="h-4 w-4 text-status-success" aria-hidden="true" />
              ) : (
                <Clock className="h-4 w-4 text-status-warning" aria-hidden="true" />
              )}
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-text-secondary">
                YOUR APPLICATION STATUS
              </span>
            </div>
            <Badge variant={statusMeta.variant} mono>
              {statusMeta.label}
            </Badge>
          </div>
          <p className="text-sm text-text-primary">
            {justSubmitted
              ? wasReplaced
                ? "Your membership application has been replaced with your latest details and placed in pending review."
                : "Application submitted! Student coordinators review submissions weekly."
              : `Logged for ${savedApp.primary_track} under Roll Number ${savedApp.roll_number} (${formatDateShort(
                  savedApp.updated_at || savedApp.created_at
                )}). ${
                  membershipOpen
                    ? "Submitting again replaces your current application cleanly with no duplicates."
                    : ""
                }`}
          </p>
          {savedApp.reviewer_notes && (
            <p className="rounded-lg border border-border bg-surface px-3 py-2 text-xs text-text-secondary">
              <strong>Reviewer note:</strong> {savedApp.reviewer_notes}
            </p>
          )}
          <p className="font-mono text-[11px] text-text-muted">ID: {savedApp.id}</p>
        </div>
      )}

      {!membershipOpen ? (
        <div className="glass-metal rounded-2xl p-5 sm:p-6">
          <span className="font-mono text-xs uppercase text-status-warning">
            APPLICATIONS STOPPED
          </span>
          <h3 className="mt-1 font-display text-xl font-bold text-text-primary">
            Applications are closed right now.
          </h3>
          <p className="mt-2 text-sm text-text-secondary">
            You can still attend open workshops on the Events page or reach out via Contact.
          </p>
        </div>
      ) : !user ? (
        <LoginRequiredGate
          title="Sign in to submit your BUILD CLUB application"
          description="Membership applications require an active @vishnu.edu.in Google sign-in. Your roll number is fetched automatically from your email."
        />
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-5" noValidate>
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
          htmlFor="join-name"
          required
          error={fieldErrors.full_name}
        >
          <input
            id="join-name"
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
            label="Primary Studio Track"
            htmlFor="join-track"
            required
            error={fieldErrors.primary_track}
          >
            <select
              id="join-track"
              value={primaryTrack}
              onChange={(e) => setPrimaryTrack(e.target.value)}
              className={inputBaseClass}
            >
              <option value="Hardware & Robotics">Hardware &amp; Robotics</option>
              <option value="IoT & Embedded Systems">IoT &amp; Embedded Systems</option>
              <option value="Software & AI Systems">Software &amp; AI Systems</option>
              <option value="Industrial & UI Design">Industrial &amp; UI Design</option>
              <option value="Creative Technology">Creative Technology</option>
            </select>
          </FieldWrapper>

          <FieldWrapper
            label="GitHub / Portfolio / LinkedIn (Optional)"
            htmlFor="join-portfolio"
            error={fieldErrors.portfolio_url}
          >
            <input
              id="join-portfolio"
              type="url"
              value={effectivePortfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://github.com/username"
              className={inputBaseClass}
            />
          </FieldWrapper>
        </div>

        <FieldWrapper
          label="Tools, Languages, or Interests"
          htmlFor="join-skills"
          required
          hint="Beginners are welcome—list anything you're curious to learn or already tinker with."
          error={fieldErrors.skills_or_tools}
        >
          <input
            id="join-skills"
            type="text"
            required
            value={skillsOrTools}
            onChange={(e) => setSkillsOrTools(e.target.value)}
            placeholder="e.g. Soldering, KiCad, TypeScript, Python, CAD, Figma..."
            className={inputBaseClass}
          />
        </FieldWrapper>

        <FieldWrapper
          label="What would you like to build or experiment with?"
          htmlFor="join-why"
          required
          error={fieldErrors.why_join}
        >
          <textarea
            id="join-why"
            rows={4}
            required
            value={whyJoin}
            onChange={(e) => setWhyJoin(e.target.value)}
            placeholder="Tell us about a problem you want to explore, a prototype you'd like to ship, or why hands-on building excites you..."
            className={inputBaseClass}
          />
        </FieldWrapper>

        <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-fit">
          {submitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Submitting Application...</span>
            </>
          ) : (
            <span>{savedApp ? "Update / Replace Application" : "Submit Application"}</span>
          )}
        </Button>
        </form>
      )}
    </div>
  );
}
