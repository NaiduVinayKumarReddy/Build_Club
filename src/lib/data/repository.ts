import { randomUUID } from "node:crypto";
import { getMongoDb, isMongoConfigured } from "@/lib/db/mongodb";
import { isDemoModeEnabled, isSupabaseConfigured } from "@/lib/supabase/config";
import {
  createSupabaseServerClient,
  createSupabaseServiceClient,
} from "@/lib/supabase/server";
import type {
  AdminUserRecord,
  Announcement,
  BlogPost,
  ClubEvent,
  ClubProject,
  ClubSettings,
  ContactMessage,
  EventRegistration,
  GalleryItem,
  MembershipApplication,
  TeamMember,
} from "@/lib/types/domain";
import { getDemoDb, persistDemoDb } from "./demo-store";

export type RepoResult<T> =
  | { ok: true; data: T; mode: "mongodb" | "supabase" | "demo" }
  | { ok: false; error: string; code?: "DUPLICATE" | "CLOSED" | "NOT_FOUND" | "CONFIG" | "UNKNOWN" };

async function getReadClient() {
  if (!isSupabaseConfigured()) return null;
  return await createSupabaseServerClient();
}

function getWriteClient() {
  if (!isSupabaseConfigured()) return null;
  return createSupabaseServiceClient();
}

// ---------- PUBLIC READS ----------

export async function getClubSettings(): Promise<ClubSettings> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client.from("club_settings").select("*").eq("id", 1).maybeSingle();
    if (data) {
      return {
        club_name: data.club_name,
        tagline: data.tagline,
        institution_name: data.institution_name,
        institution_location: data.institution_location,
        contact_email: data.contact_email,
        membership_open: data.membership_open,
        membership_cohort_label: data.membership_cohort_label,
        demo_mode_banner: false,
      };
    }
  }
  return getDemoDb().settings;
}

export async function getPublishedEvents(): Promise<ClubEvent[]> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("events")
      .select("*")
      .eq("is_published", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });
    if (data) return data as ClubEvent[];
  }
  return getDemoDb().events.filter((e) => e.is_published);
}

export async function getPublishedEventBySlug(slug: string): Promise<ClubEvent | null> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("events")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    return (data as ClubEvent) ?? null;
  }
  return getDemoDb().events.find((e) => e.slug === slug && e.is_published) ?? null;
}

export async function getPublishedProjects(): Promise<ClubProject[]> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("projects")
      .select("*")
      .eq("is_published", true)
      .order("featured", { ascending: false })
      .order("created_at", { ascending: false });
    if (data) return data as ClubProject[];
  }
  return getDemoDb().projects.filter((p) => p.is_published);
}

export async function getPublishedProjectBySlug(slug: string): Promise<ClubProject | null> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("projects")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    return (data as ClubProject) ?? null;
  }
  return getDemoDb().projects.find((p) => p.slug === slug && p.is_published) ?? null;
}

export async function getPublishedTeam(): Promise<TeamMember[]> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("team_members")
      .select("*")
      .eq("is_published", true)
      .order("display_order", { ascending: true });
    if (data) return data as TeamMember[];
  }
  return [...getDemoDb().team]
    .filter((m) => m.is_published)
    .sort((a, b) => a.display_order - b.display_order);
}

export async function getPublishedGallery(): Promise<GalleryItem[]> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("gallery_items")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false });
    if (data) return data as GalleryItem[];
  }
  return getDemoDb().gallery.filter((g) => g.is_published);
}

export async function getPublishedBlogPosts(): Promise<BlogPost[]> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("blog_posts")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false });
    if (data) return data as BlogPost[];
  }
  return [...getDemoDb().blog]
    .filter((p) => p.is_published)
    .sort((a, b) => (a.published_at < b.published_at ? 1 : -1));
}

export async function getPublishedBlogPostBySlug(slug: string): Promise<BlogPost | null> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("blog_posts")
      .select("*")
      .eq("slug", slug)
      .eq("is_published", true)
      .maybeSingle();
    return (data as BlogPost) ?? null;
  }
  return getDemoDb().blog.find((p) => p.slug === slug && p.is_published) ?? null;
}

export async function getPublishedAnnouncements(): Promise<Announcement[]> {
  const client = await getReadClient();
  if (client) {
    const { data } = await client
      .from("announcements")
      .select("*")
      .eq("is_published", true)
      .order("published_at", { ascending: false });
    if (data) return data as Announcement[];
  }
  return [...getDemoDb().announcements]
    .filter((a) => a.is_published)
    .sort((a, b) => (a.published_at < b.published_at ? 1 : -1));
}

// ---------- PUBLIC SUBMISSIONS ----------

export async function createEventRegistration(input: {
  event_id: string;
  full_name: string;
  email: string;
  roll_number: string;
  branch: string;
  year_of_study: string;
  phone?: string;
  team_name?: string;
  notes?: string;
}): Promise<RepoResult<EventRegistration>> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedRoll = input.roll_number.trim().toUpperCase();

  if (isMongoConfigured()) {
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
        full_name: input.full_name,
        email: normalizedEmail,
        roll_number: normalizedRoll,
        branch: input.branch,
        year_of_study: input.year_of_study,
        phone: input.phone || null,
        team_name: input.team_name || null,
        notes: input.notes || null,
        status,
        created_at: new Date().toISOString(),
      };
      await regs.insertOne(record);
      if (status === "confirmed") {
        await eventsCol.updateOne(
          { id: ev.id },
          { $inc: { registered_count: 1 } }
        );
      }
      return { ok: true, data: record, mode: "mongodb" };
    } catch {
      return { ok: false, error: "Could not save registration.", code: "UNKNOWN" };
    }
  }

  if (isSupabaseConfigured()) {
    const client = getWriteClient() ?? (await getReadClient());
    if (!client) {
      return { ok: false, error: "Database connection unavailable.", code: "CONFIG" };
    }

    const { data: ev, error: evErr } = await client
      .from("events")
      .select("id, title, registration_status, capacity, registered_count, is_published")
      .eq("id", input.event_id)
      .maybeSingle();

    if (evErr || !ev || !ev.is_published) {
      return { ok: false, error: "Event not found.", code: "NOT_FOUND" };
    }
    if (ev.registration_status === "full" || ev.registration_status === "closed") {
      return { ok: false, error: "Registration for this event is closed.", code: "CLOSED" };
    }

    const { data: existing } = await client
      .from("event_registrations")
      .select("id")
      .eq("event_id", input.event_id)
      .or(`email.eq.${normalizedEmail},roll_number.eq.${normalizedRoll}`)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        error: "You are already registered for this event with this email or roll number.",
        code: "DUPLICATE",
      };
    }

    const status = ev.registered_count >= ev.capacity ? "waitlisted" : "confirmed";
    const { data: created, error } = await client
      .from("event_registrations")
      .insert({
        event_id: input.event_id,
        full_name: input.full_name,
        email: normalizedEmail,
        roll_number: normalizedRoll,
        branch: input.branch,
        year_of_study: input.year_of_study,
        phone: input.phone || null,
        team_name: input.team_name || null,
        notes: input.notes || null,
        status,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          error: "Duplicate registration detected for this event.",
          code: "DUPLICATE",
        };
      }
      return { ok: false, error: error.message, code: "UNKNOWN" };
    }

    if (status === "confirmed") {
      await client
        .from("events")
        .update({ registered_count: ev.registered_count + 1 })
        .eq("id", ev.id);
    }

    return {
      ok: true,
      data: { ...(created as EventRegistration), event_title: ev.title },
      mode: "supabase",
    };
  }

  // Development / Demo Mode (never permitted in production builds)
  if (!isDemoModeEnabled()) {
    return {
      ok: false,
      error:
        "Online submissions are currently unavailable because the database is not configured yet. Please check back soon.",
      code: "CONFIG",
    };
  }

  const db = getDemoDb();
  const ev = db.events.find((e) => e.id === input.event_id && e.is_published);
  if (!ev) {
    return { ok: false, error: "Event not found.", code: "NOT_FOUND" };
  }
  if (ev.registration_status === "full" || ev.registration_status === "closed") {
    return { ok: false, error: "Registration for this event is currently closed.", code: "CLOSED" };
  }

  const duplicate = db.registrations.find(
    (r) =>
      r.event_id === input.event_id &&
      (r.email.toLowerCase() === normalizedEmail || r.roll_number.toUpperCase() === normalizedRoll)
  );
  if (duplicate) {
    return {
      ok: false,
      error: "Duplicate registration: this email or roll number is already registered for this event.",
      code: "DUPLICATE",
    };
  }

  const status = ev.registered_count >= ev.capacity ? "waitlisted" : "confirmed";
  const record: EventRegistration = {
    id: `reg-${randomUUID().slice(0, 8)}`,
    event_id: ev.id,
    event_title: ev.title,
    full_name: input.full_name,
    email: normalizedEmail,
    roll_number: normalizedRoll,
    branch: input.branch,
    year_of_study: input.year_of_study,
    phone: input.phone || null,
    team_name: input.team_name || null,
    notes: input.notes || null,
    status,
    created_at: new Date().toISOString(),
  };

  db.registrations.unshift(record);
  if (status === "confirmed") {
    ev.registered_count += 1;
    if (ev.registered_count >= ev.capacity) {
      ev.registration_status = "full";
    }
  }
  persistDemoDb(db);
  return { ok: true, data: record, mode: "demo" };
}

export async function createMembershipApplication(input: {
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
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedRoll = input.roll_number.trim().toUpperCase();

  if (isMongoConfigured()) {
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
      return { ok: true, data: record, mode: "mongodb" };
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

  if (isSupabaseConfigured()) {
    const client = getWriteClient() ?? (await getReadClient());
    if (!client) {
      return { ok: false, error: "Database connection unavailable.", code: "CONFIG" };
    }

    const { data: existing } = await client
      .from("membership_applications")
      .select("id")
      .or(`email.eq.${normalizedEmail},roll_number.eq.${normalizedRoll}`)
      .maybeSingle();

    if (existing) {
      return {
        ok: false,
        error: "An application with this email or roll number already exists.",
        code: "DUPLICATE",
      };
    }

    const { data, error } = await client
      .from("membership_applications")
      .insert({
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
      })
      .select("*")
      .single();

    if (error) {
      return { ok: false, error: error.message, code: "UNKNOWN" };
    }
    return { ok: true, data: data as MembershipApplication, mode: "supabase" };
  }

  if (!isDemoModeEnabled()) {
    return {
      ok: false,
      error:
        "Online submissions are currently unavailable because the database is not configured yet. Please check back soon.",
      code: "CONFIG",
    };
  }

  const db = getDemoDb();
  const duplicate = db.applications.find(
    (a) => a.email.toLowerCase() === normalizedEmail || a.roll_number.toUpperCase() === normalizedRoll
  );
  if (duplicate) {
    return {
      ok: false,
      error: "An application with this email or roll number has already been submitted.",
      code: "DUPLICATE",
    };
  }

  const record: MembershipApplication = {
    id: `app-${randomUUID().slice(0, 8)}`,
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
  db.applications.unshift(record);
  persistDemoDb(db);
  return { ok: true, data: record, mode: "demo" };
}

export async function createContactMessage(input: {
  name: string;
  email: string;
  subject: string;
  topic: ContactMessage["topic"];
  message: string;
}): Promise<RepoResult<ContactMessage>> {
  if (isMongoConfigured()) {
    try {
      const db = await getMongoDb();
      const messages = db.collection<ContactMessage>("contact_messages");
      const record: ContactMessage = {
        id: `msg-${randomUUID()}`,
        name: input.name,
        email: input.email.trim().toLowerCase(),
        subject: input.subject,
        topic: input.topic,
        message: input.message,
        status: "unread",
        created_at: new Date().toISOString(),
      };
      await messages.insertOne(record);
      return { ok: true, data: record, mode: "mongodb" };
    } catch {
      return { ok: false, error: "Could not save message.", code: "UNKNOWN" };
    }
  }

  if (isSupabaseConfigured()) {
    const client = getWriteClient() ?? (await getReadClient());
    if (!client) {
      return { ok: false, error: "Database connection unavailable.", code: "CONFIG" };
    }
    const { data, error } = await client
      .from("contact_messages")
      .insert({
        name: input.name,
        email: input.email.trim().toLowerCase(),
        subject: input.subject,
        topic: input.topic,
        message: input.message,
        status: "unread",
      })
      .select("*")
      .single();
    if (error) return { ok: false, error: error.message, code: "UNKNOWN" };
    return { ok: true, data: data as ContactMessage, mode: "supabase" };
  }

  if (!isDemoModeEnabled()) {
    return {
      ok: false,
      error:
        "Online messages are currently unavailable because the database is not configured yet. Please check back soon.",
      code: "CONFIG",
    };
  }

  const db = getDemoDb();
  const record: ContactMessage = {
    id: `msg-${randomUUID().slice(0, 8)}`,
    name: input.name,
    email: input.email.trim().toLowerCase(),
    subject: input.subject,
    topic: input.topic,
    message: input.message,
    status: "unread",
    created_at: new Date().toISOString(),
  };
  db.messages.unshift(record);
  persistDemoDb(db);
  return { ok: true, data: record, mode: "demo" };
}

// ---------- ADMIN READS & MUTATIONS ----------

export async function getAdminSnapshot() {
  if (isSupabaseConfigured()) {
    const client = getWriteClient() ?? (await getReadClient());
    if (!client) {
      return getDemoDb();
    }
    const [
      settingsRes,
      eventsRes,
      regsRes,
      projectsRes,
      teamRes,
      galleryRes,
      blogRes,
      annRes,
      appsRes,
      msgsRes,
      rolesRes,
    ] = await Promise.all([
      client.from("club_settings").select("*").eq("id", 1).maybeSingle(),
      client.from("events").select("*").order("created_at", { ascending: false }),
      client
        .from("event_registrations")
        .select("*, events(title)")
        .order("created_at", { ascending: false }),
      client.from("projects").select("*").order("created_at", { ascending: false }),
      client.from("team_members").select("*").order("display_order", { ascending: true }),
      client.from("gallery_items").select("*").order("created_at", { ascending: false }),
      client.from("blog_posts").select("*").order("published_at", { ascending: false }),
      client.from("announcements").select("*").order("published_at", { ascending: false }),
      client.from("membership_applications").select("*").order("created_at", { ascending: false }),
      client.from("contact_messages").select("*").order("created_at", { ascending: false }),
      client.from("admin_roles").select("*").order("created_at", { ascending: false }),
    ]);

    const regs = (regsRes.data ?? []).map((row) => {
      const typed = row as EventRegistration & { events?: { title?: string } | null };
      return {
        ...typed,
        event_title: typed.events?.title ?? typed.event_title,
      };
    });

    return {
      settings: (settingsRes.data as ClubSettings) ?? getDemoDb().settings,
      events: (eventsRes.data as ClubEvent[]) ?? [],
      registrations: regs,
      projects: (projectsRes.data as ClubProject[]) ?? [],
      team: (teamRes.data as TeamMember[]) ?? [],
      gallery: (galleryRes.data as GalleryItem[]) ?? [],
      blog: (blogRes.data as BlogPost[]) ?? [],
      announcements: (annRes.data as Announcement[]) ?? [],
      applications: (appsRes.data as MembershipApplication[]) ?? [],
      messages: (msgsRes.data as ContactMessage[]) ?? [],
      adminRoles: (rolesRes.data as AdminUserRecord[]) ?? [],
    };
  }

  return getDemoDb();
}
