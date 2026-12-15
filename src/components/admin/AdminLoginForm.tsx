"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { FieldWrapper, inputBaseClass } from "@/components/ui/FormField";

export function AdminLoginForm({
  supabaseConfigured,
  demoEnabled,
}: {
  supabaseConfigured: boolean;
  demoEnabled: boolean;
}) {
  const router = useRouter();
  const [email, setEmail] = useState(
    supabaseConfigured ? "" : "admin-demo@vishnu.edu.in"
  );
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Sign-in failed.");
        return;
      }
      router.push("/admin/dashboard");
      router.refresh();
    } catch {
      setError("Network error during sign-in.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col gap-6 rounded-[20px] border border-border bg-surface p-6 sm:p-8">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center gap-2 text-accent-secondary">
          <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          <span className="font-mono text-xs uppercase tracking-wider">
            STUDIO ADMINISTRATION
          </span>
        </div>
        <h1 className="font-display text-2xl font-bold text-text-primary">
          Coordinator Sign In
        </h1>
        <p className="text-sm text-text-secondary">
          Authorized access for BUILD CLUB leads and faculty coordinators at Vishnu Institute
          of Technology.
        </p>
      </div>

      {!supabaseConfigured && demoEnabled && (
        <div className="rounded-xl border border-border bg-surface-secondary p-3.5 text-xs leading-relaxed text-text-secondary">
          <span className="block font-mono font-semibold text-accent-secondary">
            DEVELOPMENT DEMO MODE ACTIVE
          </span>
          Supabase environment variables are not configured. Sign in with{" "}
          <code className="font-mono text-text-primary">admin-demo@vishnu.edu.in</code> to
          test full admin CRUD locally.
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-status-error bg-surface-secondary p-3 text-xs text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <FieldWrapper label="Administrator Email" htmlFor="admin-email" required>
          <input
            id="admin-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@vishnu.edu.in"
            className={inputBaseClass}
          />
        </FieldWrapper>

        {supabaseConfigured && (
          <FieldWrapper label="Password" htmlFor="admin-password" required>
            <input
              id="admin-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className={inputBaseClass}
            />
          </FieldWrapper>
        )}

        <Button type="submit" variant="primary" size="lg" disabled={loading} className="mt-1">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>Authenticating...</span>
            </>
          ) : (
            <span>
              {supabaseConfigured ? "Sign In to Dashboard" : "Enter Demo Admin Studio"}
            </span>
          )}
        </Button>
      </form>
    </div>
  );
}
