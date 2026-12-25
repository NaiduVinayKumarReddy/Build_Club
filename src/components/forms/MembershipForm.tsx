"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { triggerForgeSparkBurst } from "@/components/cinematic/AmbientAtelierCanvas";
import { membershipApplicationSchema } from "@/lib/validations/schemas";
import type { MembershipApplication } from "@/lib/types/domain";

export function MembershipForm({ membershipOpen }: { membershipOpen: boolean }) {
  const { user, loading } = useAuth();
  const { reduceEffects } = useCinematic();
  const [fullName, setFullName] = useState<string | null>(null);
  const [rollNumber, setRollNumber] = useState<string | null>(null);
  const [branch, setBranch] = useState<string | null>(null);
  const [yearOfStudy, setYearOfStudy] = useState<string | null>(null);
  const [primaryTrack, setPrimaryTrack] = useState("Hardware & Robotics");
  const [skillsOrTools, setSkillsOrTools] = useState("");
  const [whyJoin, setWhyJoin] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [result, setResult] = useState<{
    application: MembershipApplication;
    mode: "mongodb" | "supabase" | "demo";
  } | null>(null);

  const effectiveFullName = fullName ?? user?.name ?? "";
  const effectiveRollNumber = rollNumber ?? user?.rollNumber ?? "";
  const effectiveBranch = branch ?? user?.branch ?? "CSE";
  const effectiveYearOfStudy = yearOfStudy ?? user?.yearOfStudy ?? "2nd Year";
  const effectivePortfolioUrl = portfolioUrl ?? user?.linkedinUrl ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const payload = {
      full_name: effectiveFullName,
      email: user?.email || "",
      roll_number: effectiveRollNumber,
      branch: effectiveBranch,
      year_of_study: effectiveYearOfStudy,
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
      setResult({ application: json.application, mode: json.mode });
    } catch {
      setErrorMsg("Network error while submitting application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (!membershipOpen) {
    return (
      <div className="glass-metal rounded-2xl p-5 sm:p-6">
        <span className="font-mono text-xs uppercase text-status-warning">
          APPLICATIONS PAUSED
        </span>
        <h3 className="mt-1 font-display text-xl font-bold text-text-primary">
          Applications are closed right now.
        </h3>
        <p className="mt-2 text-sm text-text-secondary">
          You can still attend open workshops on the Events page or reach out via Contact.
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
        title="Sign in to submit your BUILD CLUB application"
        description="Membership applications require an active @vishnu.edu.in Google sign-in so coordinators can review your verified campus identity and profile."
      />
    );
  }

  if (result) {
    return (
      <motion.div
        initial={reduceEffects ? false : { opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        role="status"
        className="glass-metal hud-corners flex flex-col gap-3 rounded-2xl border-accent-secondary/60 p-6 shadow-[0_0_32px_rgba(198,242,78,0.18)]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-accent-secondary">
            <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            <span className="font-mono text-xs font-semibold uppercase tracking-widest">
              APPLICATION SUBMITTED
            </span>
          </div>
          <Sparkles className="h-5 w-5 text-accent" aria-hidden="true" />
        </div>
        <h3 className="font-display text-2xl font-bold text-soft-white">
          Thanks for applying, {result.application.full_name}.
        </h3>
        <p className="text-sm leading-relaxed text-titanium">
          Your application for the{" "}
          <span className="font-semibold text-soft-white">
            {result.application.primary_track}
          </span>{" "}
          track is logged with ID{" "}
          <span className="font-mono text-accent-secondary">{result.application.id}</span>.
          Student coordinators review submissions weekly.
        </p>
      </motion.div>
    );
  }

  return (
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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

        <FieldWrapper
          label="Vishnu Institute Roll Number"
          htmlFor="join-roll"
          required
          error={fieldErrors.roll_number}
        >
          <input
            id="join-roll"
            type="text"
            required
            value={effectiveRollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g. 23PA1A0501"
            className={inputBaseClass}
          />
        </FieldWrapper>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <FieldWrapper
          label="Verified Email"
          htmlFor="join-email"
          required
          error={fieldErrors.email}
        >
          <input
            id="join-email"
            type="email"
            required
            readOnly
            value={user.email}
            className={`${inputBaseClass} opacity-80`}
          />
        </FieldWrapper>

        <FieldWrapper label="Branch" htmlFor="join-branch" required error={fieldErrors.branch}>
          <select
            id="join-branch"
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
          htmlFor="join-year"
          required
          error={fieldErrors.year_of_study}
        >
          <select
            id="join-year"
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
          <span>Submit Application</span>
        )}
      </Button>
    </form>
  );
}
