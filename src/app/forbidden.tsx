import Link from "next/link";
import { ShieldAlert } from "lucide-react";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";

export default function ForbiddenPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-text-primary">
      <SiteHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className="flex flex-1 items-center justify-center px-4 py-12"
      >
        <div className="w-full max-w-lg rounded-lg border border-border bg-surface p-6 shadow-sm sm:p-8">
          <div className="flex items-center gap-2.5 text-status-error">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span className="font-mono text-xs font-bold uppercase tracking-widest">
              403 // ACCESS DENIED
            </span>
          </div>

          <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
            Admin access required
          </h1>

          <p className="mt-2.5 text-sm leading-relaxed text-text-secondary">
            Your signed-in <span className="font-mono text-text-primary">@vishnu.edu.in</span>{" "}
            account does not have administrator permissions for the studio console.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center rounded bg-accent px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-on-accent hover:bg-accent-hover"
            >
              Return Home
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center rounded border border-border-strong bg-surface-secondary px-5 py-2.5 font-mono text-xs font-semibold uppercase tracking-wider text-text-primary hover:border-accent"
            >
              Contact Coordinators
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
