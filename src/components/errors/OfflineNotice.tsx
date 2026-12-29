"use client";

import React, { useSyncExternalStore } from "react";
import { WifiOff } from "lucide-react";

function subscribe(onChange: () => void) {
  window.addEventListener("online", onChange);
  window.addEventListener("offline", onChange);
  return () => {
    window.removeEventListener("online", onChange);
    window.removeEventListener("offline", onChange);
  };
}

/** Says why nothing loads while the connection is gone, and leaves as soon as it is back. */
export function OfflineNotice() {
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center p-gutter-md">
      {!online && (
        <p className="step-enter flex items-center gap-gutter-sm rounded bg-primary px-gutter-md py-gutter-sm font-body text-body-md text-on-primary">
          <WifiOff className="h-5 w-5 shrink-0 text-workshop-amber" aria-hidden="true" />
          You are offline. Pages will load again once you reconnect.
        </p>
      )}
    </div>
  );
}
