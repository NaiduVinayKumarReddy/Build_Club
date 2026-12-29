import React from "react";
import { SiteFooter } from "@/components/footer/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";

/** A circuit with one gap: the lines are drawn in, then the loose ends spark. */
function BrokenCircuit() {
  return (
    <svg viewBox="0 0 420 260" fill="none" aria-hidden="true" className="broken-circuit w-full max-w-[420px]">
      <g stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <path pathLength={1} d="M20 190h74v-96h66" />
        <path pathLength={1} d="M400 70h-64v96h-76" />
        <path pathLength={1} d="M20 230h380" />
        <rect pathLength={1} x="70" y="122" width="48" height="36" rx="4" className="fill-mist-mint" />
        <rect pathLength={1} x="312" y="100" width="48" height="36" rx="4" className="fill-mist-mint" />
        <circle pathLength={1} cx="166" cy="94" r="6" />
        <circle pathLength={1} cx="254" cy="166" r="6" />
      </g>
      <g className="stroke-workshop-amber" strokeWidth="3" strokeLinecap="round">
        <path className="spark" d="M184 104l14 8" />
        <path className="spark" d="M180 116l8 14" />
        <path className="spark" d="M236 156l-14-8" />
        <path className="spark" d="M240 144l-8-14" />
      </g>
    </svg>
  );
}

/** One look for everything that can go wrong: a missing page, a failed one, or no permission. */
export function StatusScreen({
  label,
  title,
  children,
  actions,
  site = true,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
  actions: React.ReactNode;
  /** The website's own header and footer; off in the CMS. */
  site?: boolean;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      {site && <SiteHeader />}
      <main
        id="main-content"
        tabIndex={-1}
        className="blueprint-grid relative isolate flex flex-1 items-center outline-none"
      >
        <div className="page-container grid items-center gap-gutter-xl section-y lg:grid-cols-[1fr_minmax(0,420px)]">
          <div className="flex flex-col items-start gap-gutter-md">
            <p className="font-mono text-mono-md uppercase text-secondary">{label}</p>
            <h1 className="max-w-[18ch] text-balance font-display text-display-md-mobile text-on-surface md:text-display-lg">
              {title}
            </h1>
            <div className="max-w-[52ch] font-body text-body-lg text-on-surface-variant">{children}</div>
            <div className="mt-gutter-sm flex flex-wrap gap-gutter-sm">{actions}</div>
          </div>
          <div className="order-first justify-self-center text-secondary max-lg:w-3/5 max-lg:max-w-[260px] max-lg:justify-self-start lg:order-none">
            <BrokenCircuit />
          </div>
        </div>
      </main>
      {site && <SiteFooter />}
    </div>
  );
}
