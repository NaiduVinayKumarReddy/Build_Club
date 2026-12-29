"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { membershipApplicationSchema } from "@/lib/validations/schemas";
import type { MembershipApplication, MembershipApplicationStatus } from "@/lib/types/domain";
import { cn, formatDateShort } from "@/lib/utilities/cn";

const STATUS: Record<
  MembershipApplicationStatus,
  { label: string; variant: "highlight" | "warning" | "error" | "secondary" }
> = {
  pending: { label: "Pending review", variant: "warning" },
  shortlisted: { label: "Shortlisted", variant: "secondary" },
  accepted: { label: "Accepted", variant: "highlight" },
  declined: { label: "Declined", variant: "error" },
};

const BRANCHES = [
  ["CSE", "CSE"],
  ["ECE", "ECE"],
  ["EEE", "EEE"],
  ["MECH", "Mechanical"],
  ["CIVIL", "Civil"],
  ["IT", "IT"],
  ["AI-DS", "AI & Data Science"],
];
const YEARS = ["1st Year", "2nd Year", "3rd Year", "4th Year"];
const TRACKS = [
  ["Hardware & Robotics", "Robotics & Hardware"],
  ["IoT & Embedded Systems", "Sensors & Electronics"],
  ["Software & AI Systems", "Software & AI"],
  ["Industrial & UI Design", "3D & Product Design"],
  ["Still Exploring", "Still Exploring / Open to All"],
];

/** Answers wait here while a signed-out applicant goes through Google sign-in. */
const DRAFT_KEY = "buildclub-join-draft";

interface Draft {
  full_name: string;
  roll_number: string;
  email: string;
  branch: string;
  year_of_study: string;
  primary_track: string;
  portfolio_url: string;
  skills_or_tools: string;
  why_join: string;
}

const rollFromEmail = (email: string) => email.split("@")[0].toUpperCase();

function validate(draft: Draft): Record<string, string> {
  const errors: Record<string, string> = {};
  const parsed = membershipApplicationSchema.safeParse({
    ...draft,
    branch: draft.branch || undefined,
    year_of_study: draft.year_of_study || undefined,
  });
  if (!parsed.success) {
    for (const issue of parsed.error.issues) errors[String(issue.path[0])] ??= issue.message;
  }
  if (!/^[^@\s]+@vishnu\.edu\.in$/i.test(draft.email.trim())) {
    errors.email = "Please use a valid @vishnu.edu.in email address.";
  }
  if (draft.roll_number.trim().length < 3) errors.roll_number = "Please enter your roll number.";
  if (!draft.branch) errors.branch = "Please select your branch.";
  if (!draft.year_of_study) errors.year_of_study = "Please select your year of study.";
  if (!draft.primary_track) errors.primary_track = "Please select a studio track.";
  return errors;
}

function Group({
  legend,
  first,
  children,
}: {
  legend: string;
  first?: boolean;
  children: React.ReactNode;
}) {
  return (
    <fieldset
      className={cn(
        "flex min-w-0 flex-col gap-gutter-md",
        !first && "border-t border-soft-border pt-gutter-md",
      )}
    >
      <legend className={cn("font-mono text-mono-sm uppercase text-outline", first ? "mb-gutter-md" : "mb-gutter-xs pr-gutter-sm")}>
        {legend}
      </legend>
      {children}
    </fieldset>
  );
}

export function MembershipForm({
  membershipOpen,
  existingApplication = null,
}: {
  membershipOpen: boolean;
  existingApplication?: MembershipApplication | null;
}) {
  const router = useRouter();
  const { user } = useAuth();
  const [saved, setSaved] = useState(existingApplication);
  const [submitted, setSubmitted] = useState<"new" | "replaced" | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [edits, setEdits] = useState<Partial<Draft>>({});

  // Bring back what was typed before the sign-in redirect
  useEffect(() => {
    if (!user) return;
    const stored = window.sessionStorage.getItem(DRAFT_KEY);
    if (!stored) return;
    window.sessionStorage.removeItem(DRAFT_KEY);
    try {
      const restored = JSON.parse(stored) as Partial<Draft>;
      queueMicrotask(() => setEdits((current) => ({ ...restored, ...current })));
    } catch {
      // An unreadable draft is not worth interrupting the applicant for
    }
  }, [user]);

  const knownTrack = TRACKS.some(([value]) => value === saved?.primary_track);
  const draft: Draft = {
    full_name: saved?.full_name ?? user?.name ?? "",
    branch: saved?.branch ?? "",
    year_of_study: saved?.year_of_study ?? "",
    primary_track: knownTrack ? (saved?.primary_track ?? "") : "",
    portfolio_url: saved?.portfolio_url ?? user?.linkedinUrl ?? "",
    skills_or_tools: saved?.skills_or_tools ?? "",
    why_join: saved?.why_join ?? "",
    roll_number: "",
    email: "",
    ...edits,
    // The signed-in account decides these two, never the form
    ...(user && {
      email: user.email,
      roll_number: user.rollNumber || rollFromEmail(user.email),
    }),
  };

  const field = (name: keyof Draft) => ({
    value: draft[name],
    "aria-invalid": Boolean(errors[name]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
      setEdits((current) => ({ ...current, [name]: e.target.value })),
  });

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setErrorMsg(null);
    const found = validate(draft);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() =>
        form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(),
      );
      return;
    }

    if (!user) {
      window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
      setNeedsLogin(true);
      return;
    }

    setSubmitting(true);
    try {
      const {
        full_name,
        branch,
        year_of_study,
        primary_track,
        skills_or_tools,
        why_join,
        portfolio_url,
      } = draft;
      const res = await fetch("/api/memberships", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name,
          branch,
          year_of_study,
          primary_track,
          skills_or_tools,
          why_join,
          portfolio_url,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Unable to submit membership application.");
        if (json.fieldErrors) setErrors(json.fieldErrors);
        return;
      }
      setSaved(json.application);
      setEdits({});
      setSubmitted(json.replaced ? "replaced" : "new");
      // Pages kept by the browser still show the state from before
      router.refresh();
    } catch {
      setErrorMsg("Network error while submitting application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div
        role="status"
        data-testid="application-status-banner"
        className="flex flex-col items-start gap-gutter-md rounded-md border border-soft-border bg-success-container p-gutter-xl"
      >
        <Icon name="task_alt" size={28} className="text-secondary" />
        <div className="flex flex-col gap-gutter-xs">
          <h3 className="font-headline text-headline-sm text-on-success-container">
            {submitted === "replaced" ? "Application updated" : "Application received"}
          </h3>
          <p className="text-pretty font-body text-body-md text-on-surface-variant">
            Thank you for applying to BUILD CLUB. Student leads will review your application and
            reach out to your @vishnu.edu.in email for a brief workshop chat.
          </p>
        </div>
        <Button type="button" variant="secondary" onClick={() => setSubmitted(null)}>
          Edit My Application
        </Button>
      </div>
    );
  }

  if (needsLogin && !user) {
    return (
      <div>
        <LoginRequiredGate
          title="One last step: sign in to send it"
          description="Your answers are saved in this browser tab. Sign in with your @vishnu.edu.in Google account, then press Submit Application again to send them."
        />
        <Button type="button" variant="secondary" onClick={() => setNeedsLogin(false)}>
          Back to the form
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-gutter-lg">
      {saved && (
        <div
          role="status"
          data-testid="application-status-banner"
          className="flex flex-col gap-gutter-sm rounded-md border border-soft-border bg-surface-container-low p-gutter-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-lg text-on-surface">Your application</span>
            <Badge variant={STATUS[saved.status].variant}>{STATUS[saved.status].label}</Badge>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            {saved.primary_track}, roll number {saved.roll_number}, sent{" "}
            {formatDateShort(saved.updated_at || saved.created_at)}.
            {membershipOpen && " Submitting again replaces it."}
          </p>
          {saved.reviewer_notes && (
            <p className="font-body text-body-sm text-on-surface">
              Reviewer note: {saved.reviewer_notes}
            </p>
          )}
        </div>
      )}

      {!membershipOpen ? (
        <div className="flex flex-col items-start gap-gutter-md py-gutter-lg">
          <span className="rounded-sm bg-warning-container px-gutter-sm py-gutter-xs font-mono text-mono-sm uppercase text-on-warning-container">
            Applications Paused
          </span>
          <div className="flex flex-col gap-gutter-xs">
            <h3 className="font-headline text-headline-sm text-on-surface">
              Applications are closed right now.
            </h3>
            <p className="max-w-prose text-pretty font-body text-body-md text-on-surface-variant">
              BUILD CLUB coordinators have paused new applications. You can still attend open events
              or reach out through the Contact page.
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-gutter-xl">
          <Group legend="01 · Student Details" first>
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <FieldWrapper label="Full Name" htmlFor="join-name" required error={errors.full_name}>
                <input
                  id="join-name"
                  type="text"
                  autoComplete="name"
                  required
                  placeholder="e.g., Karthikeya Varma"
                  className={inputBaseClass}
                  {...field("full_name")}
                />
              </FieldWrapper>
              <FieldWrapper
                label="Vishnu Institute Roll Number"
                htmlFor="join-roll"
                required
                error={errors.roll_number}
              >
                <input
                  id="join-roll"
                  type="text"
                  required
                  readOnly={Boolean(user)}
                  placeholder="e.g., 23PA1A0501"
                  className={cn(
                    inputBaseClass.replace("font-body text-body-md", "font-mono text-mono-md"),
                    "uppercase read-only:bg-surface-container-low",
                  )}
                  {...field("roll_number")}
                />
              </FieldWrapper>
            </div>
            <FieldWrapper
              label="Institutional Email"
              htmlFor="join-email"
              required
              error={errors.email}
            >
              <input
                id="join-email"
                type="email"
                inputMode="email"
                autoComplete="email"
                required
                readOnly={Boolean(user)}
                placeholder="rollnumber@vishnu.edu.in"
                className={cn(inputBaseClass, "read-only:bg-surface-container-low")}
                {...field("email")}
              />
            </FieldWrapper>
          </Group>

          <Group legend="02 · Branch & Studio Track">
            <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
              <FieldWrapper label="Branch" htmlFor="join-branch" required error={errors.branch}>
                <select id="join-branch" required className={inputBaseClass} {...field("branch")}>
                  <option value="" disabled>
                    Select branch
                  </option>
                  {BRANCHES.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </FieldWrapper>
              <FieldWrapper
                label="Year of Study"
                htmlFor="join-year"
                required
                error={errors.year_of_study}
              >
                <select
                  id="join-year"
                  required
                  className={inputBaseClass}
                  {...field("year_of_study")}
                >
                  <option value="" disabled>
                    Select year
                  </option>
                  {YEARS.map((year) => (
                    <option key={year}>{year}</option>
                  ))}
                </select>
              </FieldWrapper>
            </div>
            <FieldWrapper
              label="Primary Studio Track"
              htmlFor="join-track"
              required
              error={errors.primary_track}
            >
              <select
                id="join-track"
                required
                className={inputBaseClass}
                {...field("primary_track")}
              >
                <option value="" disabled>
                  Choose a primary track
                </option>
                {TRACKS.map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </FieldWrapper>
          </Group>

          <Group legend="03 · Skills & Curiosity">
            <FieldWrapper
              label="GitHub / Portfolio / LinkedIn"
              htmlFor="join-link"
              optional
              error={errors.portfolio_url}
            >
              <input
                id="join-link"
                type="url"
                placeholder="https://github.com/username"
                className={inputBaseClass}
                {...field("portfolio_url")}
              />
            </FieldWrapper>
            <FieldWrapper
              label="Tools, Languages, or Interests"
              htmlFor="join-tools"
              required
              error={errors.skills_or_tools}
            >
              <input
                id="join-tools"
                type="text"
                required
                placeholder="e.g., Arduino, Python, KiCad, Fusion 360, soldering, or none yet"
                className={inputBaseClass}
                {...field("skills_or_tools")}
              />
            </FieldWrapper>
            <FieldWrapper
              label="What would you like to build or experiment with?"
              htmlFor="join-idea"
              required
              error={errors.why_join}
            >
              <textarea
                id="join-idea"
                rows={4}
                required
                placeholder="Share a rough idea, a problem you want to explore, or something you want to learn how to make..."
                className={inputBaseClass}
                {...field("why_join")}
              />
            </FieldWrapper>
          </Group>

          {errorMsg && (
            <p role="alert" className="font-body text-body-sm text-error">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-col justify-between gap-gutter-md pt-gutter-sm sm:flex-row sm:items-center">
            <span className="font-body text-body-sm text-outline">
              Fields marked with <span className="text-error">*</span> are required.
            </span>
            <Button type="submit" size="lg" disabled={submitting}>
              {submitting ? "Submitting..." : "Submit Application"}
              <Icon name="arrow_forward" size={18} />
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
