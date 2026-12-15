import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/AdminLoginForm";
import { getAdminSession } from "@/lib/auth/admin-session";
import { isDemoModeEnabled, isSupabaseConfigured } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin Sign In",
};

export default async function AdminLoginPage() {
  const session = await getAdminSession();
  if (session) {
    redirect("/admin/dashboard");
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

      <main className="my-10 flex flex-1 items-center justify-center">
        <AdminLoginForm
          supabaseConfigured={isSupabaseConfigured()}
          demoEnabled={isDemoModeEnabled()}
        />
      </main>

      <footer className="text-center font-mono text-[11px] text-text-muted">
        BUILD CLUB // VISHNU INSTITUTE OF TECHNOLOGY — PROTECTED COORDINATOR PORTAL
      </footer>
    </div>
  );
}
