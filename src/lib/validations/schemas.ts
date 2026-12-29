import { z } from "zod";
import { BRANCHES, YEARS } from "@/lib/validations/team-registration";

const HTTP_URL = /^https?:\/\/[^\s]+$/i;

/** Optional external link. Only http(s) is accepted, so `javascript:` URLs never reach an href. */
const optionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !v || HTTP_URL.test(v), { message: "Links must start with https:// or http://." })
  .nullable()
  .optional();

/** Site-relative path or http(s) URL. */
const mediaPath = z
  .string()
  .trim()
  .min(1, "Choose an image.")
  .max(1000)
  .refine((v) => HTTP_URL.test(v) || /^\/(?![\\/])/.test(v), {
    message: "Images must be an uploaded file, a site path or an https:// link.",
  });

/** Blank is allowed; anything else must be a full http(s) link. */
const blankOrHttpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((v) => !v || HTTP_URL.test(v), { message: "Links must start with https:// or http://." })
  .default("");

const optionalDateTime = z
  .string()
  .trim()
  .refine((v) => !v || !Number.isNaN(Date.parse(v)), { message: "Enter a valid date and time." })
  .transform((v) => (v ? new Date(v).toISOString() : null))
  .nullable()
  .optional()
  .default(null);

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
  primary_track: z.enum([
    "Hardware & Robotics",
    "IoT & Embedded Systems",
    "Software & AI Systems",
    "Industrial & UI Design",
    "Creative Technology",
    "Still Exploring",
  ]),
  branch: z
    .enum(BRANCHES, "Please select your branch.")
    .optional(),
  year_of_study: z
    .enum(YEARS, "Please select your year of study.")
    .optional(),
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
    .refine((v) => HTTP_URL.test(v), "Enter a valid URL starting with https:// or http://")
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
  starts_at: optionalDateTime,
  ends_at: optionalDateTime,
  registration_url: optionalHttpUrl,
  venue: z.string().trim().min(2).max(120),
  eligibility: z.string().trim().min(2).max(140),
  capacity: z.coerce.number().int().min(1).max(5000).nullable(),
  cover_image: mediaPath,
  cover_alt: z.string().trim().max(200).optional().default(""),
  mode: z.enum(["in_person", "online", "hybrid"]).optional().default("in_person"),
  venue_address: z.string().trim().max(300).optional().default(""),
  meeting_url: optionalHttpUrl,
  registration_enabled: z.boolean().optional().default(true),
  registration_opens_at: optionalDateTime,
  registration_closes_at: optionalDateTime,
  registration_instructions: z.string().trim().max(1000).optional().default(""),
  team_enabled: z.boolean().optional().default(false),
  team_min_size: z.coerce.number().int().min(1).max(20).optional().default(2),
  team_max_size: z.coerce.number().int().min(1).max(20).optional().default(5),
  team_member_fields: z
    .array(z.enum(["full_name", "phone", "roll_number", "year_of_study", "branch"]))
    .max(5)
    .optional()
    .default(["full_name", "phone", "roll_number", "year_of_study", "branch"]),
  payment_enabled: z.boolean().optional().default(false),
  payment_amount: z.coerce
    .number()
    .min(1, "The fee must be at least ₹1.")
    .max(100_000, "The fee can be at most ₹1,00,000.")
    .nullable()
    .optional()
    .default(null),
  payment_qr: mediaPath.or(z.literal("")).optional().default(""),
  payment_instructions: z.string().trim().max(1000).optional().default(""),
  payment_confirms: z.boolean().optional().default(true),
  whatsapp_url: z
    .string()
    .trim()
    .max(200)
    .refine((v) => !v || /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9/]+(\?\S*)?$/.test(v), {
      message: "Paste the group's invite link. It starts with https://chat.whatsapp.com/.",
    })
    .optional()
    .default(""),
  gallery: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80),
        url: mediaPath,
        caption: z.string().trim().max(200).default(""),
        alt: z.string().trim().max(200).default(""),
      })
    )
    .max(60, "An event can hold up to 60 photos.")
    .optional()
    .default([]),
  speakers: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        role: z.string().trim().max(160).default(""),
        bio: z.string().trim().max(600).default(""),
        photo_url: mediaPath.or(z.literal("")).default(""),
        link_url: blankOrHttpUrl,
      })
    )
    .max(30)
    .optional()
    .default([]),
  organizers: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        role: z.string().trim().max(120).default(""),
      })
    )
    .max(40)
    .optional()
    .default([]),
  partners: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(120),
        kind: z.enum(["Partner", "Sponsor"]).default("Partner"),
        link_url: blankOrHttpUrl,
      })
    )
    .max(30)
    .optional()
    .default([]),
  resources: z
    .array(
      z.object({
        label: z.string().trim().min(2).max(120),
        url: z
          .string()
          .trim()
          .max(500)
          .refine((v) => HTTP_URL.test(v), { message: "Add a link starting with https://." }),
        note: z.string().trim().max(200).default(""),
      })
    )
    .max(30)
    .optional()
    .default([]),
  notice: z.string().trim().max(400).optional().default(""),
  certificates: z.string().trim().max(400).optional().default(""),
  recap: z.string().trim().max(8000).optional().default(""),
  highlights: z.array(z.string().trim().min(1).max(240)).max(20).optional().default([]),
  outcomes: z.string().trim().max(4000).optional().default(""),
  results: z
    .array(
      z.object({
        position: z.string().trim().min(1).max(60),
        name: z.string().trim().min(1).max(160),
        detail: z.string().trim().max(300).default(""),
      })
    )
    .max(30)
    .optional()
    .default([]),
  seo_title: z.string().trim().max(70).optional().default(""),
  seo_description: z.string().trim().max(170).optional().default(""),
  publish_at: optionalDateTime,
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
  is_archived: z.boolean().default(false),
});

/** A draft may be saved half-finished; only its title and web address are needed. */
export const adminEventDraftSchema = adminEventSchema.extend({
  category: adminEventSchema.shape.category.default("Workshop"),
  status: adminEventSchema.shape.status.default("upcoming"),
  registration_status: adminEventSchema.shape.registration_status.default("open"),
  summary: z.string().trim().max(300).default(""),
  description: z.string().trim().max(5000).default(""),
  event_date_label: z.string().trim().max(100).default(""),
  venue: z.string().trim().max(120).default(""),
  eligibility: z.string().trim().max(140).default(""),
  capacity: z.coerce.number().int().min(1).max(5000).nullable().default(null),
  cover_image: mediaPath.or(z.literal("")).default(""),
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
  cover_image: mediaPath,
  gallery_images: z.array(mediaPath).max(12).optional().default([]),
  demo_url: optionalHttpUrl,
  repo_url: optionalHttpUrl,
  build_notes: z.string().trim().max(2000).default(""),
  featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
  is_archived: z.boolean().default(false),
});

export const adminTeamSchema = z.object({
  name: z.string().trim().min(2).max(120),
  role: z.string().trim().min(2).max(120),
  group_type: z.enum(["faculty", "leadership", "executive", "working_group"]),
  working_group: z.string().trim().min(2).max(80),
  branch: z.string().trim().max(60).default(""),
  year_label: z.string().trim().max(40).default(""),
  bio: z.string().trim().max(600).default(""),
  avatar_url: mediaPath.nullable().optional(),
  github_url: optionalHttpUrl,
  linkedin_url: optionalHttpUrl,
  instagram_url: optionalHttpUrl,
  website_url: optionalHttpUrl,
  skills: z.array(z.string().trim().min(1).max(40)).max(12).optional().default([]),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
  is_archived: z.boolean().default(false),
});

export const adminGallerySchema = z.object({
  title: z.string().trim().min(2).max(120),
  caption: z.string().trim().min(4).max(300),
  category: z.string().trim().min(2, "Enter a category.").max(40),
  event_name: z.string().trim().max(120).default(""),
  media_type: z.enum(["image", "video"]).default("image"),
  media_url: mediaPath,
  thumbnail_url: mediaPath.nullable().optional(),
  captured_label: z.string().trim().max(80).default(""),
  aspect_ratio: z.enum(["landscape", "portrait", "square"]).default("landscape"),
  featured: z.boolean().default(false),
  is_published: z.boolean().default(true),
  is_archived: z.boolean().default(false),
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
  is_archived: z.boolean().default(false),
});

export const adminJournalSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z.string().trim().min(3).max(140).regex(/^[a-z0-9-]+$/),
  excerpt: z.string().trim().min(10).max(360),
  content: z.string().trim().min(40, "Write at least a short paragraph.").max(40000),
  category: z.enum(["Engineering", "Hardware", "Studio Notes", "Community"]),
  author_name: z.string().trim().min(2).max(120),
  author_role: z.string().trim().max(120).default(""),
  cover_image: mediaPath,
  featured: z.boolean().default(false),
  is_published: z.boolean().default(false),
  is_archived: z.boolean().default(false),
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
    "journal",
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
  image_url: z.string().trim().max(1000).optional().nullable().default(null),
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
  contact_email: z.string().trim().max(140).email("Enter a valid contact email.").or(z.literal("")).optional(),
  hero_tagline: z.string().trim().max(120).optional(),
  hero_intro: z.string().trim().max(320).optional(),
  footer_blurb: z.string().trim().max(280).optional(),
  address: z.string().trim().max(220).optional(),
  faculty_name: z.string().trim().max(120).optional(),
  faculty_role: z.string().trim().max(120).optional(),
  faculty_email: z.string().trim().max(140).email("Enter a valid faculty email.").or(z.literal("")).optional(),
  github_url: optionalHttpUrl,
  instagram_url: optionalHttpUrl,
  linkedin_url: optionalHttpUrl,
  discord_url: optionalHttpUrl,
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
      journal: z.boolean().optional(),
      join_banner: z.boolean().optional(),
    })
    .optional(),
});

export const adminMemberUpdateSchema = z
  .object({
    isActive: z.boolean().optional(),
  })
  .strict();

export const adminRegistrationUpdateSchema = z
  .object({
    status: z.enum(["pending", "confirmed", "waitlisted", "cancelled"]).optional(),
    internal_notes: z.string().trim().max(2000).nullable().optional(),
    payment_decision: z.enum(["pending", "verified", "rejected"]).optional(),
    rejection_reason: z.string().trim().max(500).optional(),
  })
  .refine((v) => v.payment_decision !== "rejected" || (v.rejection_reason ?? "").length >= 5, {
    path: ["rejection_reason"],
    message: "Tell the team why the payment was rejected, so they can correct it.",
  });

export const adminApplicationUpdateSchema = z.object({
  status: z.enum(["pending", "shortlisted", "accepted", "declined"]).optional(),
  reviewer_notes: z.string().trim().max(1000).nullable().optional(),
});

export const adminMessageUpdateSchema = z.object({
  status: z.enum(["unread", "read", "replied", "archived"]),
});
