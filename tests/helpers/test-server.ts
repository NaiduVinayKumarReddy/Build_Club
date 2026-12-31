import { spawn, type ChildProcess } from "node:child_process";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";
import { MongoClient, type Db } from "mongodb";
import { startRazorpayStub, type RazorpayStub } from "./razorpay-stub";

export type TestRole = "super_admin" | "admin" | "editor" | "moderator" | "student";

export interface TestServer {
  base: string;
  db: Db;
  tokens: Record<TestRole, string>;
  razorpay: RazorpayStub;
  /** Calls the CMS endpoint the way the admin UI does. */
  cms: (
    role: TestRole,
    body: Record<string, unknown>
  ) => Promise<{ status: number; json: Record<string, unknown> & { data?: Record<string, unknown> } }>;
  stop: () => Promise<void>;
}

/**
 * Starts the production build against an empty throwaway database. Uses a random JWT secret and
 * a local MongoDB by default, so it never needs or touches real credentials.
 */
export async function startTestServer(port: number, dbName: string): Promise<TestServer> {
  if (!dbName.endsWith("_test")) throw new Error(`Refusing to use non-test database "${dbName}".`);

  const uri = process.env.TEST_MONGO_URI ?? "mongodb://127.0.0.1:27017";
  const secret = randomUUID() + randomUUID();
  const base = `http://localhost:${port}`;
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8_000 });
  await client.connect();
  const db = client.db(dbName);
  await db.dropDatabase();

  const now = new Date().toISOString();
  const roles: TestRole[] = ["super_admin", "admin", "editor", "moderator", "student"];
  const people = roles.map((role) => ({
    role,
    id: `usr-${role}`,
    email: `qa-${role.replace("_", "-")}@vishnu.edu.in`,
    name: `QA ${role}`,
  }));
  await db.collection("users").insertMany(
    people.map((p) => ({
      googleId: p.id,
      email: p.email,
      name: p.name,
      picture: null,
      domain: "vishnu.edu.in",
      isActive: true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    }))
  );
  await db.collection("admin_roles").insertMany(
    people
      .filter((p) => p.role !== "student")
      .map((p) => ({
        id: `adm-${p.role}`,
        user_id: p.id,
        email: p.email,
        full_name: p.name,
        role: p.role,
        is_active: true,
        created_at: now,
      }))
  );

  const tokens = Object.fromEntries(
    await Promise.all(
      people.map(async (p) => [
        p.role,
        await new SignJWT({ email: p.email, name: p.name, picture: null })
          .setProtectedHeader({ alg: "HS256" })
          .setSubject(p.id)
          .setIssuer("buildclub-vit")
          .setAudience("buildclub-members")
          .setIssuedAt()
          .setExpirationTime("1h")
          .sign(new TextEncoder().encode(secret)),
      ])
    )
  ) as Record<TestRole, string>;

  const razorpay = await startRazorpayStub();
  const redirect = pathToFileURL(path.resolve(process.cwd(), "tests/helpers/razorpay-redirect.mjs"));
  const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
  const proc: ChildProcess = spawn(process.execPath, [nextBin, "start", "-p", String(port)], {
    env: {
      ...process.env,
      NODE_ENV: "production",
      JWT_SECRET: secret,
      MONGO_URI: uri,
      MONGO_DB_NAME: dbName,
      NEXT_PUBLIC_SITE_URL: base,
      RAZORPAY_KEY_ID: razorpay.keyId,
      RAZORPAY_KEY_SECRET: razorpay.secret,
      RAZORPAY_STUB_PORT: String(razorpay.port),
      NODE_OPTIONS: `--import ${redirect}`,
    },
    stdio: "ignore",
  });

  const deadline = Date.now() + 25_000;
  for (;;) {
    const ready = await fetch(`${base}/api/auth/me`).then((r) => r.ok, () => false);
    if (ready) break;
    if (Date.now() > deadline) {
      proc.kill();
      throw new Error(`Test server on port ${port} did not start.`);
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  return {
    base,
    db,
    tokens,
    razorpay,
    async cms(role, body) {
      const res = await fetch(`${base}/api/admin/resource`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: `bc_member_jwt=${tokens[role]}`,
        },
        body: JSON.stringify(body),
      });
      return { status: res.status, json: await res.json() };
    },
    async stop() {
      proc.kill();
      razorpay.stop();
      await db.dropDatabase();
      await client.close();
    },
  };
}

export const sampleTeamMember = (name: string, extra: Record<string, unknown> = {}) => ({
  name,
  role: "Hardware Lead",
  group_type: "leadership",
  working_group: "Robotics",
  branch: "ECE",
  year_label: "2026-27",
  bio: "Builds rovers.",
  display_order: 1,
  is_published: true,
  ...extra,
});

export const sampleEvent = (slug: string, extra: Record<string, unknown> = {}) => ({
  title: `Event ${slug}`,
  slug,
  summary: "Solder your first board with us.",
  description: "A hands-on evening at the bench for first-time builders.",
  category: "Workshop",
  status: "upcoming",
  registration_status: "open",
  event_date_label: "Fri, 7 pm",
  venue: "Workshop Lab",
  eligibility: "All students",
  capacity: 40,
  cover_image: "/images/macro-soldering.webp",
  schedule: [{ time: "19:00", title: "Kick-off", detail: "Tools and safety" }],
  requirements: ["Laptop"],
  featured: false,
  is_published: true,
  ...extra,
});

export const sampleProject = (slug: string, extra: Record<string, unknown> = {}) => ({
  title: `Project ${slug}`,
  slug,
  tagline: "A motor driver that survives a stall.",
  description: "The first board failed because of a wrong footprint. The second one works.",
  category: "Robotics & Hardware",
  status: "Prototype",
  cover_image: "/images/project-rover.webp",
  is_published: true,
  ...extra,
});

export const sampleAnnouncement = (slug: string, extra: Record<string, unknown> = {}) => ({
  title: `Notice ${slug}`,
  slug,
  summary: "The lab opens an hour earlier.",
  body: "From Monday the lab opens at eight in the morning.",
  category: "Lab Notice",
  published_label: "29 Dec 2026",
  is_published: true,
  ...extra,
});
