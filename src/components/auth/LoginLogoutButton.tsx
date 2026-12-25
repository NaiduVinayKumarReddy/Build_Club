"use client";

import React from "react";
import { LogOut } from "lucide-react";
import { useAuth } from "@/components/auth/AuthProvider";

export function LoginLogoutButton() {
  const { logout, loggingOut } = useAuth();

  return (
    <button
      type="button"
      onClick={() => void logout()}
      disabled={loggingOut}
      className="inline-flex items-center justify-center gap-2 rounded border border-border-strong bg-surface-secondary px-5 py-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-text-primary transition-colors hover:border-accent hover:text-accent-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" aria-hidden="true" />
      <span>{loggingOut ? "Logging out..." : "Logout"}</span>
    </button>
  );
}
