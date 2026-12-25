import React from "react";
import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";
import { LoginLogoutButton } from "@/components/auth/LoginLogoutButton";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { PageBanner } from "@/components/layout/PageBanner";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { getMemberSession } from "@/lib/auth/member-jwt";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Login — BUILD CLUB",
  description:
    "Sign in to BUILD CLUB using your Vishnu Institute of Technology (@vishnu.edu.in) Google account.",
};

const ERROR_MESSAGES: Record<string, string> = {
  domain_not_allowed:
    "Only @vishnu.edu.in Google accounts are allowed to sign in. Please choose your institute email address.",
  email_unverified:
    "Your Google email address must be verified before signing in.",
  access_denied:
    "Google sign-in was cancelled. Select your @vishnu.edu.in account to continue.",
  invalid_state:
    "Your login session expired or could not be verified. Please try again.",
  oauth_not_configured:
    "Google OAuth or MongoDB authentication settings are missing on the server.",
  oauth_token_failed:
    "Could not verify the Google OAuth token. Please try signing in again.",
  oauth_profile_failed:
    "Unable to read your Google profile details. Please try again.",
  oauth_failed:
    "Authentication failed unexpectedly. Please try signing in again.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; next?: string }>;
}) {
  const [params, session] = await Promise.all([searchParams, getMemberSession()]);
  const errorMessage = params.error
    ? ERROR_MESSAGES[params.error] ?? ERROR_MESSAGES.oauth_failed
    : null;
  const nextParam =
    params.next && /^\/(?!\/)/.test(params.next) ? params.next : "/";
  const googleAuthHref =
    nextParam !== "/"
      ? `/api/auth/google?next=${encodeURIComponent(nextParam)}`
      : "/api/auth/google";

  return (
    <div className="flex min-h-screen flex-col bg-background text-text-primary">
      <SiteHeader />

      <main className="flex-1">
        <PageBanner
          eyebrow="MEMBER ACCESS"
          title="Sign in with your Vishnu account."
          description="Authentication is restricted to verified @vishnu.edu.in Google accounts."
        />

        <section className="py-[clamp(36px,5vw,72px)]">
          <div className="mx-auto max-w-[640px] px-[clamp(16px,4vw,48px)]">
            <div className="rounded-lg border border-[#DED8CA] bg-surface p-6 shadow-sm dark:border-[#222A28] md:p-8">
              {errorMessage && (
                <div
                  role="alert"
                  className="mb-6 flex items-start gap-3 rounded border border-status-error bg-surface-secondary p-4 text-sm font-medium text-status-error"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {session ? (
                <div className="space-y-6">
                  <div className="flex items-start gap-3.5 rounded border border-status-success/40 bg-status-success/10 p-4">
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-status-success"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="font-mono text-xs font-semibold uppercase tracking-wider text-status-success">
                        Signed In
                      </p>
                      <h2 className="mt-1 font-display text-2xl font-bold text-text-primary">
                        {session.name}
                      </h2>
                      <p className="mt-0.5 font-mono text-xs text-text-secondary">
                        {session.email}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <Link
                      href="/"
                      className="inline-flex items-center gap-2 rounded bg-accent px-5 py-3 font-mono text-xs font-bold uppercase tracking-[0.12em] text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
                    >
                      <span>Back to Home</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>

                    <LoginLogoutButton />
                  </div>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="flex items-start gap-3 rounded border border-border bg-surface-secondary p-4">
                    <ShieldCheck
                      className="mt-0.5 h-5 w-5 shrink-0 text-accent-text"
                      aria-hidden="true"
                    />
                    <div className="space-y-1 text-sm text-text-secondary">
                      <p className="font-semibold text-text-primary">
                        Vishnu Institute Domain Required
                      </p>
                      <p>
                        Only <span className="font-mono text-text-primary">@vishnu.edu.in</span>{" "}
                        Google accounts can sign in. Personal Gmail accounts will be rejected.
                      </p>
                    </div>
                  </div>

                  <a
                    href={googleAuthHref}
                    className="inline-flex min-h-[52px] w-full items-center justify-center gap-3 rounded bg-accent px-6 py-3.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-on-accent shadow-[0_10px_24px_-8px_rgba(224,101,47,0.45)] transition-colors hover:bg-accent-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-secondary"
                  >
                    <svg
                      className="h-4 w-4 shrink-0"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      fill="currentColor"
                    >
                      <path d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5a4.7 4.7 0 0 1-2 3.1v2.6h3.2c1.9-1.8 3.1-4.4 3.1-7.5Z" />
                      <path d="M12 22c2.7 0 5-.9 6.7-2.4l-3.2-2.6c-.9.6-2.1 1-3.5 1-2.7 0-5-1.8-5.8-4.3H2.9v2.7A10 10 0 0 0 12 22Z" />
                      <path d="M6.2 13.7a6 6 0 0 1 0-3.4V7.6H2.9a10 10 0 0 0 0 8.8l3.3-2.7Z" />
                      <path d="M12 6c1.5 0 2.8.5 3.9 1.5l2.9-2.9A10 10 0 0 0 2.9 7.6l3.3 2.7C7 7.8 9.3 6 12 6Z" />
                    </svg>
                    <span>Continue with Google (@vishnu.edu.in)</span>
                  </a>

                  <p className="text-xs leading-relaxed text-text-muted">
                    Looking to apply for workshop membership?{" "}
                    <Link
                      href="/join"
                      className="font-semibold text-accent-text underline-offset-4 hover:underline"
                    >
                      Open the membership application form
                    </Link>
                    .
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
