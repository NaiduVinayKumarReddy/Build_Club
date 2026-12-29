"use client";

import { useEffect } from "react";

/** The last resort, when even the shared layout failed. It cannot rely on any other part. */
export default function GlobalError({ error }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  const button = {
    minHeight: 48,
    padding: "0 24px",
    border: 0,
    borderRadius: 6,
    background: "#122321",
    color: "#F8FBFA",
    font: "600 16px system-ui, sans-serif",
    cursor: "pointer",
  };
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeContent: "center",
          gap: 16,
          padding: 24,
          boxSizing: "border-box",
          background: "#F8FBFA",
          color: "#122321",
          fontFamily: "system-ui, sans-serif",
          borderTop: "4px solid #E49A2E",
        }}
      >
        <title>BUILD CLUB is not available right now</title>
        <h1 style={{ margin: 0, fontSize: 32, lineHeight: 1.15 }}>BUILD CLUB did not load.</h1>
        <p role="alert" style={{ margin: 0, maxWidth: 440, fontSize: 18, lineHeight: 1.5 }}>
          The problem is on our side. Load the page again in a moment.
        </p>
        <div>
          <button type="button" style={button} onClick={() => window.location.reload()}>
            Load again
          </button>
        </div>
      </body>
    </html>
  );
}
