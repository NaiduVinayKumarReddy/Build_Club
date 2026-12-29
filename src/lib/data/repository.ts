import { randomUUID } from "node:crypto";
import { cache } from "react";
import { deriveRollNumberFromEmail } from "@/lib/auth/member-jwt";
import { getCmsComponentsCollection, getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { CLUB_SECTIONS_READY } from "@/lib/data/launch-mode";
import { CLUB_CONTACT_CONFIG } from "@/lib/data/site-config";
import {
  canRegisterNow,
  getRegistrationState,
  sortEventsForDisplay,
  withCurrentLifecycle,
} from "@/lib/utilities/event-time";
import type {
  AdminUserRecord,
  Announcement,
  BlogPost,
  ClubEvent,
  ClubProject,
  ClubSettings,
  CmsComponentBlock,
  CmsTargetPage,
  ContactMessage,
  EventRegistration,
  GalleryItem,
  MemberProfileRecord,
  MembershipApplication,
  SiteChrome,
  SiteSectionVisibility,
  TeamMember,
} from "@/lib/types/domain";

export type RepoResult<T> =
  | { ok: true; data: T; replaced?: boolean; mode: "mongodb" }
  | { ok: false; error: string; code?: "DUPLICATE" | "CLOSED" | "NOT_FOUND" | "CONFIG" | "UNKNOWN" };

export const DEFAULT_SECTION_VISIBILITY: SiteSectionVisibility = {
  hero: true,
  marquee: true,
  disciplines: true,
  workshop_showcase: true,
  activities: CLUB_SECTIONS_READY.activities,
  events: CLUB_SECTIONS_READY.events,
  projects: CLUB_SECTIONS_READY.projects,
  team: CLUB_SECTIONS_READY.team,
  mentors: CLUB_SECTIONS_READY.mentors,
  gallery: CLUB_SECTIONS_READY.gallery,
  announcements: CLUB_SECTIONS_READY.announcements,
  journal: CLUB_SECTIONS_READY.journal,
  join_banner: true,
};

const DEFAULT_SETTINGS: ClubSettings = {
  club_name: "BUILD CLUB",
  tagline: "IDEAS DON'T BUILD THEMSELVES. WE DO.",
  institution_name: "Vishnu Institute of Technology",
  institution_location: "Bhimavaram, West Godavari, Andhra Pradesh 534202",
  contact_email: "",
  membership_open: true,
  membership_cohort_label: "Current semester intake",
  demo_mode_banner: false,
  sections: DEFAULT_SECTION_VISIBILITY,
};

export function resolveSectionVisibility(
  settings?: ClubSettings | null
): SiteSectionVisibility {
  return {
    ...DEFAULT_SECTION_VISIBILITY,
    ...(settings?.sections ?? {}),
  };
}

function stripMongoId<T>(doc: T & { _id?: unknown }): T {
  const rest = { ...doc } as Record<string, unknown>;
  delete rest._id;
  return rest as T;
}

// ---------- PUBLIC READS (MongoDB only; fail safe if unconfigured) ----------

/** Cached per request: the root layout and the page both need it. */
export const getClubSettings = cache(async (): Promise<ClubSettings> => {
  if (!isMongoConfigured()) return DEFAULT_SETTINGS;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<ClubSettings & { id?: number }>("club_settings")
      .findOne({ id: 1 });
    if (!doc) return DEFAULT_SETTINGS;
    return {
      club_name: doc.club_name || DEFAULT_SETTINGS.club_name,
      tagline: doc.tagline || DEFAULT_SETTINGS.tagline,
      institution_name: doc.institution_name || DEFAULT_SETTINGS.institution_name,
      institution_location:
        doc.institution_location || DEFAULT_SETTINGS.institution_location,
      contact_email: doc.contact_email ?? "",
      membership_open:
        typeof doc.membership_open === "boolean" ? doc.membership_open : true,
      membership_cohort_label:
        doc.membership_cohort_label || DEFAULT_SETTINGS.membership_cohort_label,
      demo_mode_banner: false,
      sections: {
        ...DEFAULT_SECTION_VISIBILITY,
        ...(doc.sections ?? {}),
      },
      hero_tagline: doc.hero_tagline || "",
      hero_intro: doc.hero_intro || "",
      footer_blurb: doc.footer_blurb || "",
      address: doc.address || "",
      faculty_name: doc.faculty_name || "",
      faculty_role: doc.faculty_role || "",
      faculty_email: doc.faculty_email || "",
      github_url: doc.github_url || "",
      instagram_url: doc.instagram_url || "",
      linkedin_url: doc.linkedin_url || "",
      discord_url: doc.discord_url || "",
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
});

const DEFAULT_ADDRESS = "Vishnupur, Bhimavaram, West Godavari, Andhra Pradesh 534202";
const DEFAULT_FOOTER_BLURB =
  "An independent student engineering community turning curiosity into working hardware, software, robotics, and creative technology.";

/** CMS values win; deployment variables remain the fallback for sites configured before. */
export async function getSiteChrome(): Promise<SiteChrome> {
  const s = await getClubSettings();
  const envSocial = new Map(CLUB_CONTACT_CONFIG.socialLinks.map((l) => [l.label, l.href]));
  return {
    sections: resolveSectionVisibility(s),
    contactEmail: s.contact_email || CLUB_CONTACT_CONFIG.email,
    address: s.address || DEFAULT_ADDRESS,
    footerBlurb: s.footer_blurb || DEFAULT_FOOTER_BLURB,
    faculty: {
      name: s.faculty_name || CLUB_CONTACT_CONFIG.facultyContact.name,
      role: s.faculty_role || CLUB_CONTACT_CONFIG.facultyContact.role,
      email: s.faculty_email || CLUB_CONTACT_CONFIG.facultyContact.email,
    },
    socialLinks: [
      { label: "GitHub", href: s.github_url || envSocial.get("GitHub") || "" },
      { label: "Instagram", href: s.instagram_url || envSocial.get("Instagram") || "" },
      { label: "LinkedIn", href: s.linkedin_url || envSocial.get("LinkedIn") || "" },
      { label: "Discord", href: s.discord_url || envSocial.get("Discord") || "" },
    ].filter((l) => l.href),
  };
}

export async function getVisibleCmsComponents(
  targetPage: CmsTargetPage
): Promise<CmsComponentBlock[]> {
  if (!isMongoConfigured()) return [];
  try {
    const col = await getCmsComponentsCollection();
    const docs = await col
      .find({ target_page: targetPage, is_visible: true })
      .sort({ display_order: 1, created_at: 1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

/** Published, and past its scheduled time when it has one. */
export const isPublicEvent = () => ({
  is_published: true,
  $or: [
    { publish_at: null },
    { publish_at: { $exists: false } },
    { publish_at: { $lte: new Date().toISOString() } },
  ],
});

/** The online meeting link and the WhatsApp group are private, so event lists never carry them. */
export async function getPublishedEvents(): Promise<ClubEvent[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<ClubEvent>("events")
      .find(isPublicEvent(), { projection: { meeting_url: 0, whatsapp_url: 0 } })
      .toArray();
    return sortEventsForDisplay(docs.map((d) => withCurrentLifecycle(stripMongoId(d))));
  } catch {
    return [];
  }
}

export async function getEventBySlug(
  slug: string,
  includeDrafts = false
): Promise<ClubEvent | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<ClubEvent>("events")
      .findOne(
        includeDrafts ? { slug } : { slug, ...isPublicEvent() },
        { projection: { whatsapp_url: 0 } }
      );
    return doc ? withCurrentLifecycle(stripMongoId(doc)) : null;
  } catch {
    return null;
  }
}

/** Current web address of a public event that used to live at `slug`. */
export async function getRenamedEventSlug(slug: string): Promise<string | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<ClubEvent>("events")
      .findOne({ previous_slugs: slug, ...isPublicEvent() }, { projection: { slug: 1 } });
    return doc?.slug ?? null;
  } catch {
    return null;
  }
}

export async function getMemberEventRegistration(
  eventId: string,
  email: string
): Promise<EventRegistration | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<EventRegistration>("event_registrations")
      .findOne({ event_id: eventId, email: email.trim().toLowerCase() });
    return doc ? stripMongoId(doc) : null;
  } catch {
    return null;
  }
}

export async function getMemberApplication(
  email: string
): Promise<MembershipApplication | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<MembershipApplication>("membership_applications")
      .findOne({ email: email.trim().toLowerCase() });
    return doc ? stripMongoId(doc) : null;
  } catch {
    return null;
  }
}

export async function getPublishedProjects(): Promise<ClubProject[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<ClubProject>("projects")
      .find({ is_published: true })
      .sort({ featured: -1, created_at: -1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getProjectBySlug(
  slug: string,
  includeDrafts = false
): Promise<ClubProject | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<ClubProject>("projects")
      .findOne(includeDrafts ? { slug } : { slug, is_published: true });
    return doc ? stripMongoId(doc) : null;
  } catch {
    return null;
  }
}

export async function getPublishedTeam(): Promise<TeamMember[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<TeamMember>("team_members")
      .find({ is_published: true })
      .sort({ display_order: 1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getPublishedGallery(): Promise<GalleryItem[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<GalleryItem>("gallery_items")
      .find({ is_published: true })
      .sort({ created_at: -1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getPublishedAnnouncements(): Promise<Announcement[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<Announcement>("announcements")
      .find({ is_published: true })
      .sort({ published_at: -1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getPublishedJournal(): Promise<BlogPost[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<BlogPost>("journal_posts")
      .find({ is_published: true })
      .sort({ featured: -1, published_at: -1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getJournalPostBySlug(
  slug: string,
  includeDrafts = false
): Promise<BlogPost | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<BlogPost>("journal_posts")
      .findOne(includeDrafts ? { slug } : { slug, is_published: true });
    return doc ? stripMongoId(doc) : null;
  } catch {
    return null;
  }
}

// ---------- PUBLIC SUBMISSIONS (MongoDB, Fail Closed, Replace-on-Resubmit) ----------

/** Checks the answers to an event's own questions. Unknown questions are dropped. */
export function cleanCustomResponses(event: ClubEvent, input: unknown) {
  const incoming = (input && typeof input === "object" ? input : {}) as Record<string, unknown>;
  const values: Record<string, string | boolean> = {};
  const errors: Record<string, string> = {};
  for (const field of event.custom_fields ?? []) {
    const raw = incoming[field.id];
    if (field.type === "checkbox") {
      const checked = raw === true || raw === "true";
      if (field.required && !checked) {
        errors[field.id] = `Please confirm required field: ${field.label}.`;
      }
      values[field.id] = checked;
      continue;
    }
    const text = typeof raw === "string" ? raw.trim().slice(0, 1000) : "";
    if (field.required && !text) errors[field.id] = `${field.label} is required.`;
    else if (text && field.type === "select" && field.options?.length) {
      if (!field.options.includes(text)) {
        errors[field.id] = `Invalid option selected for ${field.label}.`;
      }
    } else if (text && field.type === "number" && Number.isNaN(Number(text))) {
      errors[field.id] = `${field.label} must be a valid number.`;
    } else if (text && field.type === "url" && !/^https?:\/\/\S+$/i.test(text)) {
      errors[field.id] = `${field.label} must start with https:// or http://.`;
    }
    values[field.id] = text;
  }
  return { values, errors };
}

export async function createEventRegistration(input: {
  event_id: string;
  user_id?: string | null;
  full_name: string;
  email: string;
  phone?: string;
  team_name?: string;
  notes?: string;
  custom_responses?: Record<string, string | boolean>;
}): Promise<RepoResult<EventRegistration>> {
  if (!isMongoConfigured()) {
    return {
      ok: false,
      error: "Online registrations are currently unavailable because the database is not configured.",
      code: "CONFIG",
    };
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const derivedRoll = deriveRollNumberFromEmail(normalizedEmail);

  try {
    const db = await getMongoDb();
    const eventsCol = db.collection<ClubEvent>("events");
    const ev = await eventsCol.findOne({ id: input.event_id, ...isPublicEvent() });
    if (!ev) {
      return { ok: false, error: "Event not found.", code: "NOT_FOUND" };
    }
    const registration = getRegistrationState(ev);
    if (!canRegisterNow(registration)) {
      const error =
        registration === "off"
          ? "This event does not need registration."
          : registration === "not_open"
            ? "Registration for this event has not opened yet."
            : "Registration for this event is closed.";
      return { ok: false, error, code: "CLOSED" };
    }

    if (ev.team_enabled) {
      return { ok: false, error: "Register for this event as a team.", code: "CLOSED" };
    }
    const custom = cleanCustomResponses(ev, input.custom_responses);
    const [customError] = Object.values(custom.errors);
    if (customError) return { ok: false, error: customError, code: "UNKNOWN" };
    const cleanedResponses = custom.values;

    const regs = db.collection<EventRegistration>("event_registrations");
    const existing = await regs.findOne({
      event_id: input.event_id,
      email: normalizedEmail,
    });

    const confirmedCount = await regs.countDocuments({
      event_id: ev.id,
      status: "confirmed",
    });
    const isFull = typeof ev.capacity === "number" && confirmedCount >= ev.capacity;
    const nextStatus = isFull ? "waitlisted" : "pending";
    const now = new Date().toISOString();

    if (existing) {
      // Editing details must not cost a student the seat an organiser already confirmed
      const status = existing.status === "confirmed" ? "confirmed" : nextStatus;
      const updated = await regs.findOneAndUpdate(
        { id: existing.id },
        {
          $set: {
            event_title: ev.title,
            user_id: input.user_id ?? existing.user_id ?? null,
            full_name: input.full_name,
            email: normalizedEmail,
            roll_number: derivedRoll,
            phone: input.phone || null,
            team_name: input.team_name || null,
            notes: input.notes || null,
            custom_responses: cleanedResponses,
            status,
            updated_at: now,
          },
        },
        { returnDocument: "after" }
      );
      const syncedConfirmed = await regs.countDocuments({
        event_id: ev.id,
        status: "confirmed",
      });
      await eventsCol.updateOne({ id: ev.id }, { $set: { registered_count: syncedConfirmed } });
      return {
        ok: true,
        data: updated ? stripMongoId(updated) : stripMongoId(existing),
        replaced: true,
        mode: "mongodb",
      };
    }

    const record: EventRegistration = {
      id: `reg-${randomUUID()}`,
      event_id: ev.id,
      event_title: ev.title,
      user_id: input.user_id ?? null,
      full_name: input.full_name,
      email: normalizedEmail,
      roll_number: derivedRoll,
      phone: input.phone || null,
      team_name: input.team_name || null,
      notes: input.notes || null,
      custom_responses: cleanedResponses,
      status: nextStatus,
      created_at: now,
      updated_at: now,
    };
    await regs.insertOne(record);
    return { ok: true, data: stripMongoId(record), replaced: false, mode: "mongodb" };
  } catch {
    return { ok: false, error: "Could not save registration.", code: "UNKNOWN" };
  }
}

export async function createMembershipApplication(input: {
  user_id?: string | null;
  full_name: string;
  email: string;
  primary_track: string;
  branch?: string;
  year_of_study?: string;
  skills_or_tools: string;
  why_join: string;
  portfolio_url?: string;
}): Promise<RepoResult<MembershipApplication>> {
  if (!isMongoConfigured()) {
    return {
      ok: false,
      error: "Online submissions are currently unavailable because the database is not configured.",
      code: "CONFIG",
    };
  }

  const normalizedEmail = input.email.trim().toLowerCase();
  const derivedRoll = deriveRollNumberFromEmail(normalizedEmail);
  const now = new Date().toISOString();

  try {
    const db = await getMongoDb();
    const applications = db.collection<MembershipApplication>("membership_applications");
    const existing = await applications.findOne({ email: normalizedEmail });

    if (existing) {
      const updated = await applications.findOneAndUpdate(
        { id: existing.id },
        {
          $set: {
            user_id: input.user_id ?? existing.user_id ?? null,
            full_name: input.full_name,
            email: normalizedEmail,
            roll_number: derivedRoll,
            primary_track: input.primary_track,
            // Older clients do not send these: keep what is already stored
            ...(input.branch && { branch: input.branch }),
            ...(input.year_of_study && { year_of_study: input.year_of_study }),
            skills_or_tools: input.skills_or_tools,
            why_join: input.why_join,
            portfolio_url: input.portfolio_url || null,
            status: "pending",
            reviewer_notes: null,
            updated_at: now,
          },
        },
        { returnDocument: "after" }
      );
      return {
        ok: true,
        data: updated ? stripMongoId(updated) : stripMongoId(existing),
        replaced: true,
        mode: "mongodb",
      };
    }

    const record: MembershipApplication = {
      id: `app-${randomUUID()}`,
      user_id: input.user_id ?? null,
      full_name: input.full_name,
      email: normalizedEmail,
      roll_number: derivedRoll,
      primary_track: input.primary_track,
      ...(input.branch && { branch: input.branch }),
      ...(input.year_of_study && { year_of_study: input.year_of_study }),
      skills_or_tools: input.skills_or_tools,
      why_join: input.why_join,
      portfolio_url: input.portfolio_url || null,
      status: "pending",
      reviewer_notes: null,
      created_at: now,
      updated_at: now,
    };
    await applications.insertOne(record);
    return { ok: true, data: stripMongoId(record), replaced: false, mode: "mongodb" };
  } catch {
    return { ok: false, error: "Could not save application.", code: "UNKNOWN" };
  }
}

export async function createContactMessage(input: {
  user_id?: string | null;
  name: string;
  email: string;
  subject: string;
  topic: ContactMessage["topic"];
  message: string;
}): Promise<RepoResult<ContactMessage>> {
  if (!isMongoConfigured()) {
    return {
      ok: false,
      error: "Online messages are currently unavailable because the database is not configured.",
      code: "CONFIG",
    };
  }

  try {
    const db = await getMongoDb();
    const messages = db.collection<ContactMessage>("contact_messages");
    const record: ContactMessage = {
      id: `msg-${randomUUID()}`,
      user_id: input.user_id ?? null,
      name: input.name,
      email: input.email.trim().toLowerCase(),
      subject: input.subject,
      topic: input.topic,
      message: input.message,
      status: "unread",
      created_at: new Date().toISOString(),
    };
    await messages.insertOne(record);
    return { ok: true, data: stripMongoId(record), mode: "mongodb" };
  } catch {
    return { ok: false, error: "Could not save message.", code: "UNKNOWN" };
  }
}

// ---------- ADMIN READS (MongoDB only; zero Demo Mode fallback) ----------

export async function getAdminSnapshot() {
  if (!isMongoConfigured()) {
    throw new Error("Database not configured.");
  }

  const db = await getMongoDb();
  const [
    settingsDoc,
    events,
    registrations,
    projects,
    team,
    gallery,
    announcements,
    applications,
    messages,
    adminRoles,
    components,
    rawUsers,
    journal,
  ] = await Promise.all([
    db.collection<ClubSettings & { id?: number }>("club_settings").findOne({ id: 1 }),
    db.collection<ClubEvent>("events").find({}).sort({ created_at: -1 }).toArray(),
    db
      .collection<EventRegistration>("event_registrations")
      .find({})
      .sort({ created_at: -1 })
      .toArray(),
    db.collection<ClubProject>("projects").find({}).sort({ created_at: -1 }).toArray(),
    db.collection<TeamMember>("team_members").find({}).sort({ display_order: 1 }).toArray(),
    db.collection<GalleryItem>("gallery_items").find({}).sort({ created_at: -1 }).toArray(),
    db.collection<Announcement>("announcements").find({}).sort({ published_at: -1 }).toArray(),
    db
      .collection<MembershipApplication>("membership_applications")
      .find({})
      .sort({ created_at: -1 })
      .toArray(),
    db.collection<ContactMessage>("contact_messages").find({}).sort({ created_at: -1 }).toArray(),
    db.collection<AdminUserRecord>("admin_roles").find({}).sort({ created_at: -1 }).toArray(),
    db
      .collection<CmsComponentBlock>("cms_components")
      .find({})
      .sort({ target_page: 1, display_order: 1, created_at: -1 })
      .toArray(),
    db.collection("users").find({}).sort({ lastLoginAt: -1 }).toArray(),
    db.collection<BlogPost>("journal_posts").find({}).sort({ created_at: -1 }).toArray(),
  ]);

  const eventTitleMap = new Map(events.map((e) => [e.id, e.title]));

  const members: MemberProfileRecord[] = rawUsers.map((u) => {
    const email = String(u.email ?? "").trim().toLowerCase();
    const customPictureFileId =
      typeof u.customPictureFileId === "string" ? u.customPictureFileId : null;
    const googlePicture =
      typeof u.googlePicture === "string"
        ? u.googlePicture
        : typeof u.picture === "string"
        ? u.picture
        : null;
    return {
      id: String(u._id),
      googleId: String(u.googleId ?? ""),
      email,
      name: String(u.name ?? ""),
      rollNumber: deriveRollNumberFromEmail(email),
      picture: customPictureFileId ? `/api/profile/files/${customPictureFileId}` : googlePicture,
      googlePicture,
      customPictureFileId,
      linkedinUrl: typeof u.linkedinUrl === "string" ? u.linkedinUrl : null,
      bio: typeof u.bio === "string" ? u.bio : null,
      resumeFileId: typeof u.resumeFileId === "string" ? u.resumeFileId : null,
      resumeFileName: typeof u.resumeFileName === "string" ? u.resumeFileName : null,
      resumeMimeType: typeof u.resumeMimeType === "string" ? u.resumeMimeType : null,
      resumeSizeBytes: typeof u.resumeSizeBytes === "number" ? u.resumeSizeBytes : null,
      resumeUpdatedAt: typeof u.resumeUpdatedAt === "string" ? u.resumeUpdatedAt : null,
      isActive: u.isActive !== false,
      createdAt: String(u.createdAt ?? ""),
      updatedAt: String(u.updatedAt ?? ""),
      lastLoginAt: String(u.lastLoginAt ?? ""),
    };
  });

  const normalizedSettings: ClubSettings = settingsDoc
    ? {
        ...DEFAULT_SETTINGS,
        ...stripMongoId(settingsDoc),
        sections: {
          ...DEFAULT_SECTION_VISIBILITY,
          ...(settingsDoc.sections ?? {}),
        },
      }
    : DEFAULT_SETTINGS;

  return {
    settings: normalizedSettings,
    events: events.map((d) => stripMongoId(d)),
    registrations: registrations.map((r) => ({
      ...stripMongoId(r),
      event_title: eventTitleMap.get(r.event_id) || r.event_title || r.event_id,
    })),
    projects: projects.map((d) => stripMongoId(d)),
    team: team.map((d) => stripMongoId(d)),
    gallery: gallery.map((d) => stripMongoId(d)),
    announcements: announcements.map((d) => stripMongoId(d)),
    applications: applications.map((d) => stripMongoId(d)),
    messages: messages.map((d) => stripMongoId(d)),
    adminRoles: adminRoles.map((d) => stripMongoId(d)),
    journal: journal.map((d) => stripMongoId(d)),
    components: components.map((d) => stripMongoId(d)),
    members,
  };
}
