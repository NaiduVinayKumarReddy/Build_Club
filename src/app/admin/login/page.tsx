import React from "react";
import Link from "next/link";
import { forbidden, redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAdminAuthStatus } from "@/lib/auth/admin-session";
import { isJwtConfigured } from "@/lib/auth/member-jwt";
import { isMongoConfigured } from "@/lib/db/mongodb";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Sign In",
};

export default async function AdminLoginPage() {
  const configured = isMongoConfigured() && isJwtConfigured();
  if (configured) {
    const auth = await getAdminAuthStatus();
    if (auth.status === "authorized") {
      redirect("/admin/dashboard");
    }
    if (auth.status === "forbidden") {
      forbidden();
    }
  }

  return (
    <div className="atelier-grid flex min-h-screen flex-col justify-between bg-obsidian p-4 text-soft-white sm:p-8">
      <header className="mx-auto flex w-full max-w-[1440px] items-center justify-between">
        <Link
          href="/"
          className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-secondary hover:text-accent"
        >
          ← Return to BUILD CLUB
        </Link>
        <span className="font-mono text-[11px] uppercase tracking-widest text-titanium">
          BUILD CLUB // ATELIER ADMIN
        </span>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="my-10 flex flex-1 items-center justify-center"
      >
        <AdminLoginForm configured={configured} />
      </main>

      <footer className="text-center font-mono text-[11px] text-text-muted">
        BUILD CLUB // VISHNU INSTITUTE OF TECHNOLOGY — PROTECTED COORDINATOR PORTAL
      </footer>
    </div>
  );
}
