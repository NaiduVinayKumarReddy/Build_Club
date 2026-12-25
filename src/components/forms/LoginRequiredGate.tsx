"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Lock } from "lucide-react";

export function LoginRequiredGate({
  title,
  description,
  nextHash = "",
}: {
  title: string;
  description: string;
  nextHash?: string;
}) {
  const pathname = usePathname() || "/";
  const target = `${pathname}${nextHash}`;
  const loginHref =
    target && target !== "/"
      ? `/api/auth/google?next=${encodeURIComponent(target)}`
      : "/api/auth/google";

  return (
    <div
      data-testid="login-required-gate"
      className="flex flex-col gap-4 rounded-2xl border border-border-strong bg-surface-secondary p-6"
    >
      <div className="flex items-center gap-2 text-accent-text">
        <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span className="font-mono text-[11px] font-bold uppercase tracking-widest">
          VISHNU STUDENT SIGN-IN REQUIRED
        </span>
      </div>
      <div>
        <h3 className="font-display text-xl font-bold text-text-primary">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
          {description}
        </p>
      </div>
      <div>
        <a
          href={loginHref}
          className="inline-flex min-h-[44px] items-center gap-2 rounded bg-accent px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
        >
          <span>Login with @vishnu.edu.in Google</span>
          <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
