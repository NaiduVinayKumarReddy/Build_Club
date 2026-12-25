"use client";

import React from "react";
import { AlertCircle, ArrowRight, ShieldCheck } from "lucide-react";

export function AdminLoginForm({
  configured,
}: {
  configured: boolean;
}) {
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
          Admin Sign In
        </h1>
        <p className="text-sm text-text-secondary">
          Sign in with your authorized <span className="font-mono">@vishnu.edu.in</span>{" "}
          Google account to access BUILD CLUB controls.
        </p>
      </div>

      {!configured ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-status-error bg-surface-secondary p-4 text-sm text-status-error"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            Admin access is unavailable because required database or authentication
            configuration is missing on the server.
          </span>
        </div>
      ) : (
        <a
          href="/api/auth/google?next=%2Fadmin%2Fdashboard"
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded bg-accent px-5 py-3 font-mono text-xs font-bold uppercase tracking-wider text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
        >
          <span>Continue with Google (@vishnu.edu.in)</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
