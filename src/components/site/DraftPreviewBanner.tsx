import React from "react";

export function DraftPreviewBanner() {
  return (
    <p
      role="status"
      className="border-b border-status-warning bg-status-warning px-4 py-2.5 text-center text-sm font-semibold text-on-warning"
    >
      Draft preview. Only signed-in club staff can see this page.
    </p>
  );
}
