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
    <div className="flex min-h-screen flex-col justify-between bg-obsidian p-4 text-soft-white sm:p-8">
      <header className="mx-auto flex w-full max-w-[1200px] items-center justify-between">
        <Link
          href="/"
          className="font-label text-label-lg text-secondary hover:underline"
        >
          ← Return to BUILD CLUB
        </Link>
        <span className="font-mono text-mono-sm text-outline">
          BUILD CLUB Admin
        </span>
      </header>

      <main
        id="main-content"
        tabIndex={-1}
        className="my-10 flex flex-1 items-center justify-center"
      >
        <AdminLoginForm configured={configured} />
      </main>

      <footer className="text-center font-mono text-mono-sm text-outline">
        BUILD CLUB · Vishnu Institute of Technology
      </footer>
    </div>
  );
}
