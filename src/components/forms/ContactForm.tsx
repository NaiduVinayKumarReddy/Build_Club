"use client";

import React, { useState } from "react";
import { AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { motion } from "motion/react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { triggerForgeSparkBurst } from "@/components/cinematic/AmbientAtelierCanvas";
import { useCinematic } from "@/components/cinematic/CinematicProvider";
import { contactMessageSchema } from "@/lib/validations/schemas";

export function ContactForm() {
  const { user, loading } = useAuth();
  const { reduceEffects } = useCinematic();
  const [name, setName] = useState<string | null>(null);
  const [topic, setTopic] = useState("General");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [sentMode, setSentMode] = useState<"mongodb" | "supabase" | "demo" | null>(null);

  const effectiveName = name ?? user?.name ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});

    const parsed = contactMessageSchema.safeParse({
      name: effectiveName,
      email: user?.email || "",
      topic,
      subject,
      message,
    });
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setErrorMsg("Please check the highlighted fields.");
      return;
    }

    setSubmitting(true);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Unable to send message.");
        if (json.fieldErrors) setFieldErrors(json.fieldErrors);
        return;
      }
      triggerForgeSparkBurst(0.8);
      setSentMode(json.mode);
      setSubject("");
      setMessage("");
    } catch {
      setErrorMsg("Network error while sending message.");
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
    return (
      <LoginRequiredGate
        title="Sign in to message BUILD CLUB"
        description="Direct workshop messages require your verified @vishnu.edu.in Google account so student organizers can reply to you accurately."
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
      {sentMode && (
        <motion.div
          initial={reduceEffects ? false : { opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          role="status"
          className="glass-metal relative overflow-hidden rounded-xl border border-accent-secondary/60 p-5 text-sm shadow-[0_0_28px_rgba(198,242,78,0.16)]"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs font-bold tracking-widest text-accent-secondary">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>MESSAGE SENT</span>
            </div>
            <Sparkles className="h-4 w-4 text-accent-text" aria-hidden="true" />
          </div>
          <p className="mt-2 text-text-primary">
            Message delivered to BUILD CLUB student organizers.
          </p>
        </motion.div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-status-error bg-surface-secondary p-3.5 text-sm text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldWrapper label="Your Name" htmlFor="contact-name" required error={fieldErrors.name}>
          <input
            id="contact-name"
            type="text"
            required
            value={effectiveName}
            onChange={(e) => setName(e.target.value)}
            placeholder="Full name"
            className={inputBaseClass}
          />
        </FieldWrapper>

        <FieldWrapper
          label="Verified Email Address"
          htmlFor="contact-email"
          required
          error={fieldErrors.email}
        >
          <input
            id="contact-email"
            type="email"
            required
            readOnly
            value={user.email}
            className={`${inputBaseClass} opacity-80`}
          />
        </FieldWrapper>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FieldWrapper label="Topic" htmlFor="contact-topic" required error={fieldErrors.topic}>
          <select
            id="contact-topic"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            className={inputBaseClass}
          >
            <option value="General">General Question</option>
            <option value="Collaboration">Project / Department Collaboration</option>
            <option value="Event Inquiry">Event Inquiry</option>
            <option value="Lab Access">Workbench / Lab Access</option>
          </select>
        </FieldWrapper>

        <FieldWrapper label="Subject" htmlFor="contact-subject" required error={fieldErrors.subject}>
          <input
            id="contact-subject"
            type="text"
            required
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief subject line"
            className={inputBaseClass}
          />
        </FieldWrapper>
      </div>

      <FieldWrapper label="Message" htmlFor="contact-message" required error={fieldErrors.message}>
        <textarea
          id="contact-message"
          rows={5}
          required
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="How can BUILD CLUB help or collaborate with you?"
          className={inputBaseClass}
        />
      </FieldWrapper>

      <Button type="submit" variant="primary" size="lg" disabled={submitting} className="w-fit">
        {submitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>Sending...</span>
          </>
        ) : (
          <span>Send Message</span>
        )}
      </Button>
    </form>
  );
}
