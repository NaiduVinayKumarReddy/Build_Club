/**
 * Pre-launch section readiness flags for deployment.
 * Set a flag to `true` once verified club records for that section are ready to display publicly.
 */
export const CLUB_SECTIONS_READY = {
  activities: false,
  projects: false,
  events: false,
  team: false,
  mentors: false,
  gallery: false,
  announcements: false,
} as const;

export type ReadySectionKey = keyof typeof CLUB_SECTIONS_READY;

export interface NavItem {
  href: string;
  label: string;
  readyKey?: ReadySectionKey;
  /** Keep link visible in navigation even while the section displays its pre-launch state. */
  alwaysInNav?: boolean;
}

/**
 * Single source of truth for primary navigation links shared across
 * the desktop header, mobile drawer, and footer columns.
 */
export const PRIMARY_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
  { href: "/activities", label: "Activities", readyKey: "activities" },
  { href: "/events", label: "Events", readyKey: "events", alwaysInNav: true },
  { href: "/projects", label: "Projects", readyKey: "projects" },
  { href: "/team", label: "Team", readyKey: "team", alwaysInNav: true },
  { href: "/gallery", label: "Gallery", readyKey: "gallery", alwaysInNav: true },
  { href: "/announcements", label: "Announcements", readyKey: "announcements" },
];

export const UTILITY_NAV_ITEMS: readonly NavItem[] = [
  { href: "/contact", label: "Contact" },
];

export function isNavItemVisible(item: NavItem): boolean {
  if (item.alwaysInNav) return true;
  return item.readyKey ? CLUB_SECTIONS_READY[item.readyKey] : true;
}

export function isNavHrefVisible(href: string): boolean {
  const match =
    PRIMARY_NAV_ITEMS.find((item) => item.href === href) ??
    UTILITY_NAV_ITEMS.find((item) => item.href === href);
  return match ? isNavItemVisible(match) : false;
}

export function getVisiblePrimaryNav(): NavItem[] {
  return PRIMARY_NAV_ITEMS.filter(isNavItemVisible);
}

export function getVisibleUtilityNav(): NavItem[] {
  return UTILITY_NAV_ITEMS.filter(isNavItemVisible);
}
