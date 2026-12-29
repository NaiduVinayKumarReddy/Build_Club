"use client";

import React, { useState } from "react";
import { useAuth } from "@/components/auth/AuthProvider";
import { LoginRequiredGate } from "@/components/forms/LoginRequiredGate";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";
import { Icon } from "@/components/ui/Icon";
import { contactMessageSchema } from "@/lib/validations/schemas";

export function ContactForm() {
  const { user, loading } = useAuth();
  const [name, setName] = useState<string | null>(null);
  const [topic, setTopic] = useState("General");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);

  const effectiveName = name ?? user?.name ?? "";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFieldErrors({});
    setSent(false);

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
      setSent(true);
      setSubject("");
      setMessage("");
    } catch {
      setErrorMsg("Network error while sending message.");
    } finally {
      setSubmitting(false);
    }
  }

  // Signed-out visitors see the sign-in panel straight away instead of a loading message
  if (loading || !user) {
    return (
      <LoginRequiredGate
        title="Sign in to message BUILD CLUB"
        description={
          <>
            Direct workshop messages require your verified{" "}
            <span className="font-mono text-mono-md text-on-surface">@vishnu.edu.in</span> Google
            account so student organizers can reply to you accurately.
          </>
        }
      />
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
      {sent && (
        <div
          role="status"
          className="flex flex-col items-start gap-gutter-sm rounded-md border border-soft-border bg-success-container p-gutter-lg"
        >
          <Icon name="mark_email_read" size={24} className="text-secondary" />
          <h3 className="font-headline text-title-md text-on-success-container">
            Message sent to workshop organizers
          </h3>
          <p className="font-body text-body-sm text-on-surface-variant">
            We will reply to your @vishnu.edu.in account soon.
          </p>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="font-body text-body-sm text-error">
          {errorMsg}
        </p>
      )}

      <p className="font-body text-body-sm text-on-surface-variant">
        Signed in as <span className="break-all text-on-surface">{user.email}</span>
      </p>

      <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
        <FieldWrapper label="Your Name" htmlFor="contact-name" required error={fieldErrors.name}>
          <input
            id="contact-name"
            type="text"
            autoComplete="name"
            required
            aria-invalid={Boolean(fieldErrors.name)}
            value={effectiveName}
            onChange={(e) => setName(e.target.value)}
            className={inputBaseClass}
          />
        </FieldWrapper>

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
      </div>

      <FieldWrapper label="Subject" htmlFor="contact-subject" required error={fieldErrors.subject}>
        <input
          id="contact-subject"
          type="text"
          required
          aria-invalid={Boolean(fieldErrors.subject)}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="e.g., Robotics workshop collaboration"
          className={inputBaseClass}
        />
      </FieldWrapper>

      <FieldWrapper label="Message" htmlFor="contact-message" required error={fieldErrors.message}>
        <textarea
          id="contact-message"
          rows={4}
          required
          aria-invalid={Boolean(fieldErrors.message)}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder="Write your question or proposal for BUILD CLUB..."
          className={inputBaseClass}
        />
      </FieldWrapper>

      <div className="flex justify-end pt-gutter-xs">
        <Button type="submit" disabled={submitting}>
          {submitting ? "Sending..." : "Send Message"}
        </Button>
      </div>
    </form>
  );
}
