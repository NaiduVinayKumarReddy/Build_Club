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
