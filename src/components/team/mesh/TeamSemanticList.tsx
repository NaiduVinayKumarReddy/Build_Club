import React from "react";
import type { MeshTeamMember } from "./team-mesh-types";

export function TeamSemanticList({ members }: { members: MeshTeamMember[] }) {
  return (
    <section aria-label="Complete BUILD CLUB member roster" className="mesh-sr-only">
      <h2>All {members.length} BUILD CLUB members</h2>
      <ul>
        {members.map((m) => (
          <li key={m.id}>
            <span>{m.name}</span> — <span>{m.role}</span> ({m.team}, {m.branch}, {m.year})
          </li>
        ))}
      </ul>
    </section>
  );
}
