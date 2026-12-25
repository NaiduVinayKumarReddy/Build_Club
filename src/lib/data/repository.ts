import { randomUUID } from "node:crypto";
import { getCmsComponentsCollection, getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { CLUB_SECTIONS_READY } from "@/lib/data/launch-mode";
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
  SiteSectionVisibility,
  TeamMember,
} from "@/lib/types/domain";

export type RepoResult<T> =
  | { ok: true; data: T; mode: "mongodb" }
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
  blog: false,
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

export async function getClubSettings(): Promise<ClubSettings> {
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
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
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

export async function getPublishedEvents(): Promise<ClubEvent[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<ClubEvent>("events")
      .find({ is_published: true })
      .sort({ featured: -1, created_at: -1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getPublishedEventBySlug(slug: string): Promise<ClubEvent | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<ClubEvent>("events")
      .findOne({ slug, is_published: true });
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

export async function getPublishedProjectBySlug(slug: string): Promise<ClubProject | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<ClubProject>("projects")
      .findOne({ slug, is_published: true });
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

export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  if (!isMongoConfigured()) return [];
  try {
    const db = await getMongoDb();
    const docs = await db
      .collection<BlogPost>("blog_posts")
      .find({ is_published: true })
      .sort({ published_at: -1 })
      .toArray();
    return docs.map((d) => stripMongoId(d));
  } catch {
    return [];
  }
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  if (!isMongoConfigured()) return null;
  try {
    const db = await getMongoDb();
    const doc = await db
      .collection<BlogPost>("blog_posts")
      .findOne({ slug, is_published: true });
    return doc ? stripMongoId(doc) : null;
  } catch {
    return null;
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

// ---------- PUBLIC SUBMISSIONS (MongoDB, Fail Closed) ----------

export async function createEventRegistration(input: {
  event_id: string;
  user_id?: string | null;
  nickname?: string | null;
  full_name: string;
  email: string;
  roll_number: string;
  branch: string;
  year_of_study: string;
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
  const normalizedRoll = input.roll_number.trim().toUpperCase();

  try {
    const db = await getMongoDb();
    const eventsCol = db.collection<ClubEvent>("events");
    const ev = await eventsCol.findOne({ id: input.event_id, is_published: true });
    if (!ev) {
      return { ok: false, error: "Event not found.", code: "NOT_FOUND" };
    }
    if (ev.registration_status === "full" || ev.registration_status === "closed") {
      return { ok: false, error: "Registration for this event is closed.", code: "CLOSED" };
    }

    // Validate custom fields defined by the event in CMS
    const cleanedResponses: Record<string, string | boolean> = {};
    const customFields = Array.isArray(ev.custom_fields) ? ev.custom_fields : [];
    const incoming = input.custom_responses ?? {};
    for (const field of customFields) {
      const rawVal = incoming[field.id];
      if (field.type === "checkbox") {
        const checked = Boolean(rawVal === true || rawVal === "true");
        if (field.required && !checked) {
          return {
            ok: false,
            error: `Please confirm required field: ${field.label}.`,
            code: "UNKNOWN",
          };
        }
        cleanedResponses[field.id] = checked;
        continue;
      }

      const strVal = typeof rawVal === "string" ? rawVal.trim() : "";
      if (field.required && !strVal) {
        return {
          ok: false,
          error: `${field.label} is required.`,
          code: "UNKNOWN",
        };
      }
      if (strVal) {
        if (field.type === "select" && field.options?.length && !field.options.includes(strVal)) {
          return {
            ok: false,
            error: `Invalid option selected for ${field.label}.`,
            code: "UNKNOWN",
          };
        }
        if (field.type === "number" && Number.isNaN(Number(strVal))) {
          return {
            ok: false,
            error: `${field.label} must be a valid number.`,
            code: "UNKNOWN",
          };
        }
        if (field.type === "url" && !/^https?:\/\/\S+$/i.test(strVal)) {
          return {
            ok: false,
            error: `${field.label} must start with https:// or http://.`,
            code: "UNKNOWN",
          };
        }
      }
      cleanedResponses[field.id] = strVal;
    }

    const regs = db.collection<EventRegistration>("event_registrations");
    const existing = await regs.findOne({
      event_id: input.event_id,
      $or: [{ email: normalizedEmail }, { roll_number: normalizedRoll }],
    });
    if (existing) {
      return {
        ok: false,
        error: "Duplicate registration: this email or roll number is already registered for this event.",
        code: "DUPLICATE",
      };
    }
    const status = ev.registered_count >= ev.capacity ? "waitlisted" : "confirmed";
    const record: EventRegistration = {
      id: `reg-${randomUUID()}`,
      event_id: ev.id,
      event_title: ev.title,
      user_id: input.user_id ?? null,
      nickname: input.nickname ?? null,
      full_name: input.full_name,
      email: normalizedEmail,
      roll_number: normalizedRoll,
      branch: input.branch,
      year_of_study: input.year_of_study,
      phone: input.phone || null,
      team_name: input.team_name || null,
      notes: input.notes || null,
      custom_responses: cleanedResponses,
      status,
      created_at: new Date().toISOString(),
    };
    await regs.insertOne(record);
    if (status === "confirmed") {
      await eventsCol.updateOne({ id: ev.id }, { $inc: { registered_count: 1 } });
    }
    return { ok: true, data: stripMongoId(record), mode: "mongodb" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("E11000")) {
      return {
        ok: false,
        error: "Duplicate registration: this email or roll number is already registered for this event.",
        code: "DUPLICATE",
      };
    }
    return { ok: false, error: "Could not save registration.", code: "UNKNOWN" };
  }
}

export async function createMembershipApplication(input: {
  user_id?: string | null;
  nickname?: string | null;
  full_name: string;
  email: string;
  roll_number: string;
  branch: string;
  year_of_study: string;
  primary_track: string;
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
  const normalizedRoll = input.roll_number.trim().toUpperCase();

  try {
    const db = await getMongoDb();
    const applications = db.collection<MembershipApplication>("membership_applications");
    const existing = await applications.findOne({
      $or: [{ email: normalizedEmail }, { roll_number: normalizedRoll }],
    });
    if (existing) {
      return {
        ok: false,
        error: "An application with this email or roll number already exists.",
        code: "DUPLICATE",
      };
    }
    const record: MembershipApplication = {
      id: `app-${randomUUID()}`,
      user_id: input.user_id ?? null,
      nickname: input.nickname ?? null,
      full_name: input.full_name,
      email: normalizedEmail,
      roll_number: normalizedRoll,
      branch: input.branch,
      year_of_study: input.year_of_study,
      primary_track: input.primary_track,
      skills_or_tools: input.skills_or_tools,
      why_join: input.why_join,
      portfolio_url: input.portfolio_url || null,
      status: "pending",
      reviewer_notes: null,
      created_at: new Date().toISOString(),
    };
    await applications.insertOne(record);
    return { ok: true, data: stripMongoId(record), mode: "mongodb" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("E11000")) {
      return {
        ok: false,
        error: "An application with this email or roll number already exists.",
        code: "DUPLICATE",
      };
    }
    return { ok: false, error: "Could not save application.", code: "UNKNOWN" };
  }
}

export async function createContactMessage(input: {
  user_id?: string | null;
  nickname?: string | null;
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
      nickname: input.nickname ?? null,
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
    blog,
    announcements,
    applications,
    messages,
    adminRoles,
    components,
    rawUsers,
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
    db.collection<BlogPost>("blog_posts").find({}).sort({ published_at: -1 }).toArray(),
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
  ]);

  const eventTitleMap = new Map(events.map((e) => [e.id, e.title]));

  const members: MemberProfileRecord[] = rawUsers.map((u) => {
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
      email: String(u.email ?? ""),
      name: String(u.name ?? ""),
      nickname: typeof u.nickname === "string" ? u.nickname : null,
      picture: customPictureFileId ? `/api/profile/files/${customPictureFileId}` : googlePicture,
      googlePicture,
      customPictureFileId,
      linkedinUrl: typeof u.linkedinUrl === "string" ? u.linkedinUrl : null,
      bio: typeof u.bio === "string" ? u.bio : null,
      rollNumber: typeof u.rollNumber === "string" ? u.rollNumber : null,
      branch: typeof u.branch === "string" ? u.branch : null,
      yearOfStudy: typeof u.yearOfStudy === "string" ? u.yearOfStudy : null,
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
      event_title: r.event_title || eventTitleMap.get(r.event_id) || r.event_id,
    })),
    projects: projects.map((d) => stripMongoId(d)),
    team: team.map((d) => stripMongoId(d)),
    gallery: gallery.map((d) => stripMongoId(d)),
    blog: blog.map((d) => stripMongoId(d)),
    announcements: announcements.map((d) => stripMongoId(d)),
    applications: applications.map((d) => stripMongoId(d)),
    messages: messages.map((d) => stripMongoId(d)),
    adminRoles: adminRoles.map((d) => stripMongoId(d)),
    components: components.map((d) => stripMongoId(d)),
    members,
  };
}
