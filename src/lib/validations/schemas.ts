import { z } from "zod";

export const eventCustomFieldSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(64)
    .regex(/^[a-zA-Z0-9_-]+$/, "Field ID must be alphanumeric with hyphens or underscores."),
  label: z.string().trim().min(1, "Field label is required.").max(120),
  type: z.enum(["text", "textarea", "select", "checkbox", "number", "url"]),
  required: z.boolean().default(false),
  placeholder: z.string().trim().max(160).optional().default(""),
  options: z.array(z.string().trim().min(1).max(80)).max(30).optional().default([]),
});

export const eventRegistrationSchema = z.object({
  event_id: z.string().min(1, "Event selection is required."),
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100, "Full name is too long."),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address.")
    .max(140, "Email address is too long."),
  roll_number: z
    .string()
    .trim()
    .min(4, "Enter your college roll number (e.g., 23PA1A0501).")
    .max(24, "Roll number is too long.")
    .regex(/^[A-Za-z0-9-]+$/, "Roll number may only contain letters, numbers, and hyphens."),
  branch: z
    .string()
    .trim()
    .min(2, "Select or enter your branch.")
    .max(40, "Branch name is too long."),
  year_of_study: z.enum(["1st Year", "2nd Year", "3rd Year", "4th Year"], {
    message: "Select your current year of study.",
  }),
  phone: z
    .string()
    .trim()
    .max(20, "Phone number is too long.")
    .optional()
    .or(z.literal("")),
  team_name: z
    .string()
    .trim()
    .max(80, "Team name is too long.")
    .optional()
    .or(z.literal("")),
  notes: z
    .string()
    .trim()
    .max(500, "Notes must be under 500 characters.")
    .optional()
    .or(z.literal("")),
  custom_responses: z
    .record(z.string(), z.union([z.string().max(1000), z.boolean()]))
    .optional()
    .default({}),
});

export const membershipApplicationSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(100),
  email: z.string().trim().email("Enter a valid email address.").max(140),
  roll_number: z
    .string()
    .trim()
    .min(4, "Enter your Vishnu Institute roll number.")
    .max(24)
    .regex(/^[A-Za-z0-9-]+$/, "Roll number may only contain letters, numbers, and hyphens."),
  branch: z.string().trim().min(2, "Select your branch.").max(40),
  year_of_study: z.enum(["1st Year", "2nd Year", "3rd Year", "4th Year"]),
  primary_track: z.enum([
    "Hardware & Robotics",
    "IoT & Embedded Systems",
    "Software & AI Systems",
    "Industrial & UI Design",
    "Creative Technology",
  ]),
  skills_or_tools: z
    .string()
    .trim()
    .min(2, "Tell us a little about what tools, languages, or curiosity you bring.")
    .max(400),
  why_join: z
    .string()
    .trim()
    .min(20, "Share at least a short sentence (20+ characters) on what you want to build.")
    .max(1000),
  portfolio_url: z
    .string()
    .trim()
    .url("Enter a valid URL starting with https:// or http://")
    .optional()
    .or(z.literal("")),
});

export const contactMessageSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(100),
  email: z.string().trim().email("Enter a valid email address.").max(140),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters.").max(140),
  topic: z.enum(["General", "Collaboration", "Event Inquiry", "Lab Access"]),
  message: z
    .string()
    .trim()
    .min(15, "Message must be at least 15 characters.")
    .max(2000),
});

export const profileUpdateSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(2, "Nickname/alias must be at least 2 characters.")
    .max(32, "Nickname/alias must be 32 characters or fewer.")
    .optional()
    .or(z.literal("")),
  linkedinUrl: z
    .string()
    .trim()
    .max(220)
    .refine(
      (v) =>
        !v ||
        /^https:\/\/(www\.)?linkedin\.com\/(in|pub|company)\/[A-Za-z0-9_%\-./]+\/?$/i.test(v),
      {
        message: "Enter a valid https://linkedin.com/in/... profile URL.",
      }
    )
    .optional()
    .or(z.literal("")),
  bio: z.string().trim().max(400, "Bio must be under 400 characters.").optional().or(z.literal("")),
  rollNumber: z
    .string()
    .trim()
    .max(24)
    .refine((v) => !v || /^[A-Za-z0-9-]{4,24}$/.test(v), {
      message: "Roll number must be 4-24 letters, numbers, or hyphens.",
    })
    .optional()
    .or(z.literal("")),
  branch: z.string().trim().max(40).optional().or(z.literal("")),
  yearOfStudy: z
    .enum(["", "1st Year", "2nd Year", "3rd Year", "4th Year"])
    .optional()
    .default(""),
  useGooglePicture: z.boolean().optional(),
});

export const adminEventSchema = z.object({
  title: z.string().trim().min(3).max(140),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  summary: z.string().trim().min(10).max(300),
  description: z.string().trim().min(20).max(5000),
  category: z.enum(["Hackathon", "Workshop", "Open Lab", "Talk", "Build Sprint"]),
  status: z.enum(["upcoming", "ongoing", "past"]),
  registration_status: z.enum(["open", "closing_soon", "full", "closed"]),
  event_date_label: z.string().trim().min(2).max(100),
  starts_at: z.string().trim().nullable().optional().default(null),
  ends_at: z.string().trim().nullable().optional().default(null),
  venue: z.string().trim().min(2).max(120),
  eligibility: z.string().trim().min(2).max(140),
  capacity: z.coerce.number().int().min(1).max(2000),
  cover_image: z.string().trim().min(1),
  schedule: z
    .array(
      z.object({
        time: z.string().trim().min(1).max(60),
        title: z.string().trim().min(1).max(120),
        detail: z.string().trim().max(300).default(""),
      })
    )
    .optional()
    .default([]),
  requirements: z.array(z.string().trim().min(1).max(200)).optional().default([]),
  custom_fields: z.array(eventCustomFieldSchema).max(25).optional().default([]),
  featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
});

export const adminProjectSchema = z.object({
  title: z.string().trim().min(3).max(140),
  slug: z.string().trim().min(3).max(120).regex(/^[a-z0-9-]+$/),
  tagline: z.string().trim().min(6).max(220),
  description: z.string().trim().min(20).max(5000),
  category: z.enum(["Robotics & Hardware", "IoT & Embedded", "Creative Tech", "Software Systems"]),
  status: z.enum(["Prototype", "Active Build", "Shipped", "Research"]),
  contributors: z.array(z.string().trim().min(1)).default([]),
  technologies: z.array(z.string().trim().min(1)).default([]),
  cover_image: z.string().trim().min(1),
  demo_url: z.string().trim().url().optional().or(z.literal("")).nullable(),
  repo_url: z.string().trim().url().optional().or(z.literal("")).nullable(),
  build_notes: z.string().trim().max(2000).default(""),
  featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
});

export const adminTeamSchema = z.object({
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  group_type: z.enum(["faculty", "leadership", "executive", "working_group"]),
  working_group: z.string().trim().min(2).max(80),
  branch: z.string().trim().max(60).default(""),
  year_label: z.string().trim().max(40).default(""),
  bio: z.string().trim().max(600).default(""),
  avatar_url: z.string().trim().optional().nullable(),
  github_url: z.string().trim().optional().nullable(),
  linkedin_url: z.string().trim().optional().nullable(),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export const adminGallerySchema = z.object({
  title: z.string().trim().min(2).max(120),
  caption: z.string().trim().min(4).max(300),
  category: z.enum(["Workshops", "Hardware Builds", "Hackathons", "Studio Life"]),
  media_type: z.enum(["image", "video"]).default("image"),
  media_url: z.string().trim().min(1),
  captured_label: z.string().trim().max(80).default(""),
  aspect_ratio: z.enum(["landscape", "portrait", "square"]).default("landscape"),
  featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
});

export const adminBlogSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9-]+$/),
  excerpt: z.string().trim().min(10).max(400),
  content: z.string().trim().min(30).max(20000),
  category: z.enum(["Engineering", "Hardware", "Studio Notes", "Community"]),
  author_name: z.string().trim().min(2).max(100),
  author_role: z.string().trim().min(2).max(100),
  reading_time_minutes: z.coerce.number().int().min(1).max(60).default(5),
  cover_image: z.string().trim().min(1),
  featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
});

export const adminAnnouncementSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9-]+$/),
  summary: z.string().trim().min(10).max(360),
  body: z.string().trim().min(15).max(5000),
  category: z.enum(["Intake", "Schedule", "Lab Notice", "Showcase"]),
  priority: z.enum(["high", "normal", "low"]).default("normal"),
  published_label: z.string().trim().min(2).max(80),
  is_published: z.boolean().default(true),
});

export const adminComponentSchema = z.object({
  name: z.string().trim().min(2, "Component name is required.").max(100),
  component_type: z.enum([
    "banner",
    "callout_cta",
    "feature_grid",
    "rich_text",
    "media_split",
    "faq_list",
    "stats_strip",
  ]),
  target_page: z.enum([
    "home",
    "about",
    "events",
    "projects",
    "team",
    "gallery",
    "activities",
    "announcements",
    "join",
    "contact",
  ]),
  target_slot: z.enum(["top", "middle", "bottom"]),
  display_order: z.coerce.number().int().min(0).max(999).default(1),
  is_visible: z.boolean().default(true),
  eyebrow: z.string().trim().max(80).default(""),
  title: z.string().trim().min(2, "Heading is required.").max(160),
  subtitle: z.string().trim().max(320).default(""),
  body: z.string().trim().max(5000).default(""),
  image_url: z.string().trim().max(300).optional().nullable().default(null),
  cta_label: z.string().trim().max(60).optional().nullable().default(null),
  cta_href: z
    .string()
    .trim()
    .max(240)
    .refine((v) => !v || /^(\/(?!\/)|https?:\/\/)/i.test(v), {
      message: "CTA link must start with / or https://",
    })
    .optional()
    .nullable()
    .default(null),
  items: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(120),
        detail: z.string().trim().max(400).default(""),
        badge: z.string().trim().max(40).optional().default(""),
      })
    )
    .max(20)
    .optional()
    .default([]),
});

export const adminRoleCreateSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid @vishnu.edu.in email address.")
    .refine((v) => v.endsWith("@vishnu.edu.in"), {
      message: "Admin accounts must use an @vishnu.edu.in email address.",
    }),
  full_name: z.string().trim().min(2).max(120),
  role: z.enum(["super_admin", "admin", "editor", "moderator"]),
  is_active: z.boolean().default(true),
});

export const adminRoleUpdateSchema = z
  .object({
    full_name: z.string().trim().min(2).max(120).optional(),
    role: z.enum(["super_admin", "admin", "editor", "moderator"]).optional(),
    is_active: z.boolean().optional(),
  })
  .strict();

export const adminSettingsUpdateSchema = z.object({
  club_name: z.string().trim().min(2).max(120).optional(),
  tagline: z.string().trim().min(2).max(240).optional(),
  institution_name: z.string().trim().min(2).max(180).optional(),
  institution_location: z.string().trim().min(2).max(180).optional(),
  contact_email: z.string().trim().max(140).optional(),
  membership_open: z.boolean().optional(),
  membership_cohort_label: z.string().trim().min(2).max(140).optional(),
  sections: z
    .object({
      hero: z.boolean().optional(),
      marquee: z.boolean().optional(),
      disciplines: z.boolean().optional(),
      workshop_showcase: z.boolean().optional(),
      activities: z.boolean().optional(),
      events: z.boolean().optional(),
      projects: z.boolean().optional(),
      team: z.boolean().optional(),
      mentors: z.boolean().optional(),
      gallery: z.boolean().optional(),
      announcements: z.boolean().optional(),
      blog: z.boolean().optional(),
      join_banner: z.boolean().optional(),
    })
    .optional(),
});

export const adminMemberUpdateSchema = z
  .object({
    isActive: z.boolean().optional(),
    nickname: z.string().trim().max(32).nullable().optional(),
  })
  .strict();

export const adminRegistrationUpdateSchema = z.object({
  status: z.enum(["pending", "confirmed", "waitlisted", "cancelled"]),
});

export const adminApplicationUpdateSchema = z.object({
  status: z.enum(["pending", "shortlisted", "accepted", "declined"]).optional(),
  reviewer_notes: z.string().trim().max(1000).nullable().optional(),
});

export const adminMessageUpdateSchema = z.object({
  status: z.enum(["unread", "read", "replied", "archived"]),
});
