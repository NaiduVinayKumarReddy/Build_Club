"use client";

import React from "react";
import { usePathname } from "next/navigation";
import { buttonClass } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

export function LoginRequiredGate({
  title,
  description,
  nextHash = "",
}: {
  title: string;
  description: React.ReactNode;
  nextHash?: string;
}) {
  const target = `${usePathname() || "/"}${nextHash}`;
  const loginHref =
    target === "/" ? "/api/auth/google" : `/api/auth/google?next=${encodeURIComponent(target)}`;

  return (
    <div
      data-testid="login-required-gate"
      className="flex flex-col items-start gap-gutter-md py-gutter-lg"
    >
      <span className="rounded-sm bg-warning-container px-gutter-sm py-gutter-xs font-mono text-mono-sm uppercase text-on-warning-container">
        Vishnu Student Sign-In Required
      </span>
      <div className="flex flex-col gap-gutter-xs">
        <h3 className="font-headline text-headline-sm text-on-surface">{title}</h3>
        <p className="max-w-prose text-pretty font-body text-body-md text-on-surface-variant">
          {description}
        </p>
      </div>
      <a href={loginHref} className={buttonClass()}>
        <Icon name="login" size={18} />
        Login with @vishnu.edu.in Google
      </a>
    </div>
  );
}
