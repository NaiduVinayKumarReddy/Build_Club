import React from "react";
import { buttonClass } from "@/components/ui/Button";

/** The team's number and QR code, for the team leader and for club staff. */
export function TeamPassCard({
  pass,
  teamName,
}: {
  pass: { team_id: string; token: string };
  teamName: string;
}) {
  const code = `/api/team-pass/${pass.token}/qr`;
  return (
    <section
      aria-label="Team pass"
      data-testid="team-pass-card"
      className="grid grid-cols-1 overflow-hidden rounded-md border border-border-strong bg-surface sm:grid-cols-[200px_1fr]"
    >
      <div className="flex items-center justify-center border-b border-dashed border-border-strong bg-white p-gutter-md sm:border-b-0 sm:border-r">
        {/* Private address: it must not pass through the public image optimizer */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={code}
          alt={`QR code of team ${pass.team_id}`}
          width={200}
          height={200}
          className="aspect-square h-auto w-full max-w-[200px]"
        />
      </div>
      <div className="flex min-w-0 flex-col gap-gutter-md p-gutter-lg">
        <div className="min-w-0">
          <p className="font-mono text-mono-sm uppercase text-outline">Team ID</p>
          <p className="break-words font-mono text-headline-md text-on-surface">{pass.team_id}</p>
          <p className="break-words font-body text-body-md text-on-surface-variant">{teamName}</p>
        </div>
        <p className="font-body text-body-sm text-on-surface-variant">
          Scanning the code shows the team and the names, roll numbers, years and branches of its
          members. Phone numbers and payment details are not shown.
        </p>
        <div className="flex flex-wrap gap-gutter-sm">
          <a href={code} download={`${pass.team_id}.png`} className={buttonClass("primary")}>
            Download QR code
          </a>
          <a
            href={`/team-pass/${pass.token}`}
            target="_blank"
            rel="noopener noreferrer"
            className={buttonClass("secondary")}
          >
            Open team pass
          </a>
        </div>
      </div>
    </section>
  );
}
