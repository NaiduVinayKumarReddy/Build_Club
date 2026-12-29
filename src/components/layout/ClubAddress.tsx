import React from "react";

/** Splits "Village, Town, District, State PIN" over the two lines used across the design. */
export function ClubAddress({ address, className }: { address: string; className: string }) {
  const parts = address.split(",").map((p) => p.trim());
  const lines = address.includes("\n")
    ? address.split("\n")
    : [parts.slice(0, 2).join(", "), parts.slice(2).join(", ")];
  const institution = "Vishnu Institute of Technology";
  return (
    <address className={`font-body not-italic ${className}`}>
      {!address.startsWith(institution) && <span className="block">{institution}</span>}
      {lines.filter(Boolean).map((line) => (
        <span key={line} className="block">
          {line}
        </span>
      ))}
    </address>
  );
}
