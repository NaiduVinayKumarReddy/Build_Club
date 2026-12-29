export type PublishStatus = "draft" | "published" | "archived";

export type EventLifecycleStatus = "upcoming" | "ongoing" | "past";
export type EventRegistrationStatus = "open" | "closing_soon" | "full" | "closed";

export type RegistrationApprovalStatus =
  | "pending"
  | "confirmed"
  | "waitlisted"
  | "cancelled";

export type MembershipApplicationStatus =
  | "pending"
  | "shortlisted"
  | "accepted"
  | "declined";

export type MessageStatus = "unread" | "read" | "replied" | "archived";

export type AdminRole = "super_admin" | "admin" | "editor" | "moderator";

export type EventCustomFieldType =
  | "text"
  | "textarea"
  | "select"
  | "checkbox"
  | "number"
  | "url";

export interface EventCustomField {
  id: string;
  label: string;
  type: EventCustomFieldType;
  required: boolean;
  placeholder?: string;
  options?: string[];
}

export type EventMode = "in_person" | "online" | "hybrid";

export interface EventPhoto {
  id: string;
  url: string;
  caption: string;
  alt: string;
}

export interface EventSpeaker {
  name: string;
  role: string;
  bio: string;
  photo_url: string;
  link_url: string;
}

export interface EventOrganizer {
  name: string;
  role: string;
}

export interface EventPartner {
  name: string;
  kind: "Partner" | "Sponsor";
  link_url: string;
}

export interface EventResource {
  label: string;
  url: string;
  note: string;
}

export interface EventResult {
  position: string;
  name: string;
  detail: string;
}

export type TeamMemberField = "full_name" | "phone" | "roll_number" | "year_of_study" | "branch";

/** Teams saved before mobile numbers were collected have none. */
export type EventTeamMember = Record<Exclude<TeamMemberField, "phone">, string> & {
  phone?: string;
};

export type PaymentStatus = "pending" | "verified" | "rejected";

export interface RegistrationPayment {
  /** Fee at the time of submission, in rupees. */
  amount: number;
  reference: string;
  /** Reference without spaces and dashes, for spotting a reused payment. */
  reference_key: string;
  proof_id: string;
  proof_name: string;
  status: PaymentStatus;
  submitted_at: string;
  reviewed_by?: string | null;
  reviewed_at?: string | null;
  rejection_reason?: string | null;
  history?: Array<{
    at: string;
    by: string;
    action: "submitted" | PaymentStatus;
    reason?: string;
  }>;
}

export interface ClubEvent {
  id: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  category: "Hackathon" | "Workshop" | "Open Lab" | "Talk" | "Build Sprint";
  status: EventLifecycleStatus;
  registration_status: EventRegistrationStatus;
  event_date_label: string;
  starts_at: string | null;
  ends_at: string | null;
  venue: string;
  eligibility: string;
  /** `null` means there is no limit. */
  capacity: number | null;
  registered_count: number;
  cover_image: string;
  schedule: Array<{ time: string; title: string; detail: string }>;
  requirements: string[];
  custom_fields?: EventCustomField[];
  /** When set, sign-ups happen on this external page instead of the built-in form. */
  registration_url?: string | null;

  // Everything below is optional: events saved before these fields existed simply lack them.
  mode?: EventMode;
  venue_address?: string;
  /** Private: only confirmed participants may see it (or everyone when registration is off). */
  meeting_url?: string | null;
  registration_enabled?: boolean;
  registration_opens_at?: string | null;
  registration_closes_at?: string | null;
  registration_instructions?: string;
  /** One student registers a whole team. */
  team_enabled?: boolean;
  team_min_size?: number;
  team_max_size?: number;
  /** Details that must be filled in for every member. */
  team_member_fields?: TeamMemberField[];
  /** The team pays by QR code and submits proof with the registration. */
  payment_enabled?: boolean;
  /** Fee per team, in rupees. */
  payment_amount?: number | null;
  payment_qr?: string;
  payment_instructions?: string;
  /** Verifying the payment also confirms the registration. */
  payment_confirms?: boolean;
  /** Private: invitation to the WhatsApp group, shown only to teams that have registered. */
  whatsapp_url?: string;
  cover_alt?: string;
  gallery?: EventPhoto[];
  speakers?: EventSpeaker[];
  organizers?: EventOrganizer[];
  partners?: EventPartner[];
  resources?: EventResource[];
  notice?: string;
  certificates?: string;
  recap?: string;
  highlights?: string[];
  outcomes?: string;
  results?: EventResult[];
  seo_title?: string;
  seo_description?: string;
  /** A published event stays hidden from visitors until this moment. */
  publish_at?: string | null;
  /** Earlier web addresses; they redirect to the current one. Written by the server only. */
  previous_slugs?: string[];

  featured: boolean;
  is_published: boolean;
  is_archived?: boolean;
  created_at: string;
  updated_at: string;
}

export interface EventRegistration {
  id: string;
  event_id: string;
  event_title?: string;
  user_id?: string | null;
  full_name: string;
  email: string;
  roll_number: string;
  branch?: string;
  year_of_study?: string;
  phone: string | null;
  team_name: string | null;
  notes: string | null;
  custom_responses?: Record<string, string | boolean>;
  /** Short reference people can read out, such as NEXORA-4F7K2M. */
  code?: string;
  /** The first member is the team leader, who submitted the registration. */
  team_members?: EventTeamMember[];
  payment?: RegistrationPayment;
  /** Issued once the team is approved. The token is the secret part of the pass address. */
  pass?: { team_id: string; token: string; issued_at: string };
  /** Staff only. */
  internal_notes?: string | null;
  submission_key?: string;
  status: RegistrationApprovalStatus;
  created_at: string;
  updated_at?: string;
}

export interface ClubProject {
  id: string;
  slug: string;
  title: string;
  tagline: string;
  description: string;
  category: "Robotics & Hardware" | "IoT & Embedded" | "Creative Tech" | "Software Systems";
  status: "Prototype" | "Active Build" | "Shipped" | "Research";
  contributors: string[];
  technologies: string[];
  cover_image: string;
  gallery_images: string[];
  demo_url: string | null;
  repo_url: string | null;
  build_notes: string;
  featured: boolean;
  is_published: boolean;
  is_archived?: boolean;
  created_at: string;
  updated_at: string;
}

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  group_type: "faculty" | "leadership" | "executive" | "working_group";
  working_group: string;
  branch: string;
  year_label: string;
  bio: string;
  avatar_url: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  instagram_url?: string | null;
  website_url?: string | null;
  skills?: string[];
  display_order: number;
  is_published: boolean;
  is_archived?: boolean;
  created_at: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  caption: string;
  /** Any name the club chooses */
  category: string;
  /** The event the photo was taken at, if any */
  event_name?: string;
  media_type: "image" | "video";
  media_url: string;
  thumbnail_url: string | null;
  captured_label: string;
  aspect_ratio: "landscape" | "portrait" | "square";
  featured: boolean;
  is_published: boolean;
  is_archived?: boolean;
  created_at: string;
}

export interface BlogPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: "Engineering" | "Hardware" | "Studio Notes" | "Community";
  author_name: string;
  author_role: string;
  reading_time_minutes: number;
  cover_image: string;
  featured: boolean;
  is_published: boolean;
  is_archived?: boolean;
  published_at: string | null;
  created_at: string;
}

export interface Announcement {
  id: string;
  slug: string;
  title: string;
  summary: string;
  body: string;
  category: "Intake" | "Schedule" | "Lab Notice" | "Showcase";
  priority: "high" | "normal" | "low";
  published_label: string;
  is_published: boolean;
  is_archived?: boolean;
  published_at: string;
  created_at: string;
}

export interface MembershipApplication {
  id: string;
  user_id?: string | null;
  full_name: string;
  email: string;
  roll_number: string;
  branch?: string;
  year_of_study?: string;
  primary_track: string;
  skills_or_tools: string;
  why_join: string;
  portfolio_url: string | null;
  status: MembershipApplicationStatus;
  reviewer_notes: string | null;
  created_at: string;
  updated_at?: string;
}

export interface ContactMessage {
  id: string;
  user_id?: string | null;
  name: string;
  email: string;
  subject: string;
  topic: "General" | "Collaboration" | "Event Inquiry" | "Lab Access";
  message: string;
  status: MessageStatus;
  created_at: string;
}

export interface AdminUserRecord {
  id: string;
  user_id: string | null;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
}

export interface SiteSectionVisibility {
  hero: boolean;
  marquee: boolean;
  disciplines: boolean;
  workshop_showcase: boolean;
  activities: boolean;
  events: boolean;
  projects: boolean;
  team: boolean;
  mentors: boolean;
  gallery: boolean;
  announcements: boolean;
  journal: boolean;
  join_banner: boolean;
}

export interface ClubSettings {
  club_name: string;
  tagline: string;
  institution_name: string;
  institution_location: string;
  contact_email: string;
  membership_open: boolean;
  membership_cohort_label: string;
  demo_mode_banner: boolean;
  sections?: Partial<SiteSectionVisibility>;
  hero_tagline?: string;
  hero_intro?: string;
  footer_blurb?: string;
  address?: string;
  faculty_name?: string;
  faculty_role?: string;
  faculty_email?: string;
  github_url?: string;
  instagram_url?: string;
  linkedin_url?: string;
  discord_url?: string;
}

/** Public, CMS-managed values needed by the header, footer and contact page. */
export interface SiteChrome {
  sections: SiteSectionVisibility;
  contactEmail: string;
  address: string;
  footerBlurb: string;
  faculty: { name: string; role: string; email: string };
  socialLinks: Array<{ label: string; href: string }>;
}

export type CmsComponentType =
  | "banner"
  | "callout_cta"
  | "feature_grid"
  | "rich_text"
  | "media_split"
  | "faq_list"
  | "stats_strip";

export type CmsTargetPage =
  | "home"
  | "about"
  | "events"
  | "projects"
  | "team"
  | "gallery"
  | "activities"
  | "announcements"
  | "journal"
  | "join"
  | "contact";

export type CmsTargetSlot = "top" | "middle" | "bottom";

export interface CmsComponentItem {
  title: string;
  detail: string;
  badge?: string;
}

export interface CmsComponentBlock {
  id: string;
  name: string;
  component_type: CmsComponentType;
  target_page: CmsTargetPage;
  target_slot: CmsTargetSlot;
  display_order: number;
  is_visible: boolean;
  eyebrow: string;
  title: string;
  subtitle: string;
  body: string;
  image_url: string | null;
  cta_label: string | null;
  cta_href: string | null;
  items: CmsComponentItem[];
  created_at: string;
  updated_at: string;
}

export interface MemberProfileRecord {
  id: string;
  googleId: string;
  email: string;
  name: string;
  rollNumber: string;
  picture: string | null;
  googlePicture: string | null;
  customPictureFileId: string | null;
  linkedinUrl: string | null;
  bio: string | null;
  resumeFileId: string | null;
  resumeFileName: string | null;
  resumeMimeType: string | null;
  resumeSizeBytes: number | null;
  resumeUpdatedAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  lastLoginAt: string;
}
