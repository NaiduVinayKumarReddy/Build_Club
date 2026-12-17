export type MemberTier = "faculty" | "lead" | "domain-lead" | "builder" | "ops";

export type TeamDomain =
  | "Hardware & Robotics"
  | "Embedded & IoT"
  | "Software & Web"
  | "Industrial Design"
  | "Events & Community"
  | "Media";

export interface MeshMemberLinks {
  github?: string;
  linkedin?: string;
  instagram?: string;
  email?: string;
}

export interface MeshTeamMember {
  id: string;
  slug: string;
  name: string;
  role: string;
  roleAbbrev?: string;
  tier: MemberTier;
  team: TeamDomain;
  branch: string;
  year: string;
  photo: string | null;
  bio: string;
  skills: string[];
  links: MeshMemberLinks;
}

export interface MeshEdge {
  source: string;
  target: string;
  kind: "backbone" | "router" | "domain" | "mesh" | "bridge";
}

export interface MeshNetworkData {
  width: number;
  height: number;
  positions: Record<string, { x: number; y: number }>;
  edges: MeshEdge[];
}

export const TEAM_DOMAINS: TeamDomain[] = [
  "Hardware & Robotics",
  "Embedded & IoT",
  "Software & Web",
  "Industrial Design",
  "Events & Community",
  "Media",
];

export const TIER_ORDER: Record<MemberTier, number> = {
  faculty: 0,
  lead: 1,
  "domain-lead": 2,
  builder: 3,
  ops: 4,
};

export function isPlaceholderMember(member: MeshTeamMember): boolean {
  return !member.name || /coming soon|to be announced/i.test(member.name);
}

/**
 * Real-name initials (ignoring "&" and symbols) for real members;
 * crisp role abbreviation for placeholders.
 */
export function getMemberMonogram(member: MeshTeamMember): string {
  if (!isPlaceholderMember(member)) {
    const words = member.name
      .replace(/&/g, " ")
      .split(/[^a-zA-Z0-9]+/)
      .map((w) => w.trim())
      .filter(Boolean);
    if (words.length >= 2) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
  }
  if (member.roleAbbrev) return member.roleAbbrev.toUpperCase();
  const roleWords = member.role
    .replace(/&/g, " ")
    .split(/[^a-zA-Z0-9]+/)
    .map((w) => w.trim())
    .filter(Boolean);
  if (roleWords.length >= 2) {
    return (roleWords[0][0] + roleWords[1][0]).toUpperCase();
  }
  return (roleWords[0] || "BC").slice(0, 3).toUpperCase();
}

export function getTierDisplayLabel(tier: MemberTier): string {
  switch (tier) {
    case "faculty":
      return "Gateway";
    case "lead":
    case "domain-lead":
      return "Router";
    case "builder":
    case "ops":
      return "End Node";
  }
}
