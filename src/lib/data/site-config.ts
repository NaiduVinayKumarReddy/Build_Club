export interface SocialChannel {
  label: string;
  href: string;
}

export interface FacultyContactConfig {
  name: string;
  role: string;
  email: string;
}

/**
 * Public club contact channels configured at deployment time.
 * Leave values empty ("") until verified — empty fields are hidden on the Contact page.
 */
export const CLUB_CONTACT_CONFIG = {
  email: (process.env.NEXT_PUBLIC_CLUB_EMAIL ?? "").trim(),
  facultyContact: {
    name: (process.env.NEXT_PUBLIC_FACULTY_CONTACT_NAME ?? "").trim(),
    role: (process.env.NEXT_PUBLIC_FACULTY_CONTACT_ROLE ?? "").trim(),
    email: (process.env.NEXT_PUBLIC_FACULTY_CONTACT_EMAIL ?? "").trim(),
  } satisfies FacultyContactConfig,
  socialLinks: [
    {
      label: "GitHub",
      href: (process.env.NEXT_PUBLIC_CLUB_GITHUB_URL ?? "").trim(),
    },
    {
      label: "Instagram",
      href: (process.env.NEXT_PUBLIC_CLUB_INSTAGRAM_URL ?? "").trim(),
    },
    {
      label: "LinkedIn",
      href: (process.env.NEXT_PUBLIC_CLUB_LINKEDIN_URL ?? "").trim(),
    },
    {
      label: "Discord",
      href: (process.env.NEXT_PUBLIC_CLUB_DISCORD_URL ?? "").trim(),
    },
  ].filter((item) => item.href.length > 0) satisfies SocialChannel[],
};
