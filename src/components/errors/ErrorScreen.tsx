"use client";

import React, { useEffect, useTransition } from "react";
import { StatusScreen } from "@/components/errors/StatusScreen";
import { Button, ButtonLink } from "@/components/ui/Button";

/** Shown in place of a page that failed. Never shows technical details, only a reference. */
export function ErrorScreen({
  error,
  retry,
  site = true,
}: {
  error: unknown;
  retry: () => void;
  site?: boolean;
}) {
  const [retrying, startRetry] = useTransition();
  // A tab left open during a deployment asks for files that no longer exist
  const outdated =
    error instanceof Error && /ChunkLoadError|Loading chunk|dynamically imported module/i.test(`${error.name} ${error.message}`);
  const digest =
    error && typeof error === "object" && "digest" in error ? String(error.digest) : null;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <StatusScreen
      site={site}
      label={outdated ? "New version" : "Something broke"}
      title={outdated ? "The site was just updated." : "This page did not load."}
      actions={
        <>
          <Button
            type="button"
            disabled={retrying}
            onClick={() => (outdated ? window.location.reload() : startRetry(retry))}
          >
            {outdated ? "Load the new version" : retrying ? "Trying again..." : "Try again"}
          </Button>
          <ButtonLink href={site ? "/" : "/admin/dashboard"} variant="secondary">
            {site ? "Go to the home page" : "Go to the dashboard"}
          </ButtonLink>
        </>
      }
    >
      <p role="alert">
        {outdated
          ? "Load the page again to continue."
          : "The problem is on our side. Try again in a moment."}
      </p>
      {digest && (
        <p className="mt-gutter-sm font-mono text-mono-md text-outline">Reference: {digest}</p>
      )}
    </StatusScreen>
  );
}
