import fs from "node:fs";
import path from "node:path";
import type {
  AdminUserRecord,
  Announcement,
  BlogPost,
  ClubEvent,
  ClubProject,
  ClubSettings,
  CmsComponentBlock,
  ContactMessage,
  EventRegistration,
  GalleryItem,
  MemberProfileRecord,
  MembershipApplication,
  TeamMember,
} from "@/lib/types/domain";
import {
  SEED_ADMIN_ROLES,
  SEED_ANNOUNCEMENTS,
  SEED_APPLICATIONS,
  SEED_BLOG_POSTS,
  SEED_EVENTS,
  SEED_GALLERY,
  SEED_MESSAGES,
  SEED_PROJECTS,
  SEED_REGISTRATIONS,
  SEED_SETTINGS,
  SEED_TEAM,
} from "./seed-data";

export interface DemoDatabase {
  settings: ClubSettings;
  events: ClubEvent[];
  registrations: EventRegistration[];
  projects: ClubProject[];
  team: TeamMember[];
  gallery: GalleryItem[];
  blog: BlogPost[];
  announcements: Announcement[];
  applications: MembershipApplication[];
  messages: ContactMessage[];
  adminRoles: AdminUserRecord[];
  components: CmsComponentBlock[];
  members: MemberProfileRecord[];
}

function createInitialState(): DemoDatabase {
  return {
    settings: structuredClone(SEED_SETTINGS),
    events: structuredClone(SEED_EVENTS),
    registrations: structuredClone(SEED_REGISTRATIONS),
    projects: structuredClone(SEED_PROJECTS),
    team: structuredClone(SEED_TEAM),
    gallery: structuredClone(SEED_GALLERY),
    blog: structuredClone(SEED_BLOG_POSTS),
    announcements: structuredClone(SEED_ANNOUNCEMENTS),
    applications: structuredClone(SEED_APPLICATIONS),
    messages: structuredClone(SEED_MESSAGES),
    adminRoles: structuredClone(SEED_ADMIN_ROLES),
    components: [],
    members: [],
  };
}

const DEMO_STORE_PATH = path.join(process.cwd(), ".next", "buildclub-demo-store.json");

const globalForDemo = globalThis as unknown as {
  __buildClubDemoDb?: DemoDatabase;
};

export function getDemoDb(): DemoDatabase {
  if (!globalForDemo.__buildClubDemoDb) {
    try {
      if (fs.existsSync(DEMO_STORE_PATH)) {
        const raw = fs.readFileSync(DEMO_STORE_PATH, "utf-8");
        globalForDemo.__buildClubDemoDb = JSON.parse(raw) as DemoDatabase;
      } else {
        globalForDemo.__buildClubDemoDb = createInitialState();
      }
    } catch {
      globalForDemo.__buildClubDemoDb = createInitialState();
    }
  }
  return globalForDemo.__buildClubDemoDb;
}

export function persistDemoDb(db: DemoDatabase): void {
  globalForDemo.__buildClubDemoDb = db;
  try {
    const dir = path.dirname(DEMO_STORE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DEMO_STORE_PATH, JSON.stringify(db, null, 2), "utf-8");
  } catch {
    // Non-fatal in read-only runtimes; in-memory state remains active.
  }
}
