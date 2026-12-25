import fs from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const k = trimmed.slice(0, eq).trim();
    const v = trimmed.slice(eq + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

const BASE = "http://localhost:3000";
const qaRunTag = `qa-${Date.now()}`;
const qaEmail = `${qaRunTag}@vishnu.edu.in`;
const qaRoll = `99QA${String(Date.now()).slice(-6)}`;

let mongoClient: MongoClient | null = null;

describe("Live API, Auth, Security Headers & MongoDB Integration", () => {
  beforeAll(async () => {
    loadEnvLocal();
    const uri = process.env.MONGO_URI?.trim();
    if (uri) {
      mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
      await mongoClient.connect();
    }
  });

  afterAll(async () => {
    if (mongoClient) {
      const db = mongoClient.db(process.env.MONGO_DB_NAME || "buildclub");
      await db.collection("contact_messages").deleteMany({ email: qaEmail });
      await db.collection("membership_applications").deleteMany({ email: qaEmail });
      await mongoClient.close();
    }
  });

  it("verifies security headers and robots/sitemap routes", async () => {
    const res = await fetch(`${BASE}/`);
    expect(res.status).toBe(200);
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
    expect(res.headers.get("x-frame-options")).toBe("DENY");
    expect(res.headers.get("referrer-policy")).toBe("strict-origin-when-cross-origin");

    const robots = await fetch(`${BASE}/robots.txt`);
    expect(robots.status).toBe(200);
    const robotsTxt = await robots.text();
    expect(robotsTxt).toContain("Disallow: /admin/");
    expect(robotsTxt).toContain("Disallow: /api/");

    const sitemap = await fetch(`${BASE}/sitemap.xml`);
    expect(sitemap.status).toBe(200);
    const sitemapXml = await sitemap.text();
    expect(sitemapXml).toContain("<urlset");
    expect(sitemapXml).not.toContain("/admin");
  });

  it("enforces direct Google OAuth initiation with hd=vishnu.edu.in and blocks open redirects", async () => {
    const me = await fetch(`${BASE}/api/auth/me`);
    expect(me.status).toBe(200);
    expect(await me.json()).toEqual({ authenticated: false, user: null });

    const oauth = await fetch(`${BASE}/api/auth/google?next=//evil.example.com`, {
      redirect: "manual",
    });
    expect(oauth.status).toBe(307);
    const loc = oauth.headers.get("location") || "";
    expect(loc).toContain("https://accounts.google.com/o/oauth2/v2/auth");
    expect(loc).toContain("hd=vishnu.edu.in");

    const badCb = await fetch(`${BASE}/api/auth/callback/google?code=x&state=invalid`, {
      redirect: "manual",
    });
    expect(badCb.status).toBe(307);
    expect(badCb.headers.get("location")).toContain("/?auth_error=invalid_state");
  });

  it("rejects unauthenticated access to all admin endpoints", async () => {
    const getRes = await fetch(`${BASE}/api/admin/resource`);
    expect(getRes.status).toBe(401);

    const postRes = await fetch(`${BASE}/api/admin/resource`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "events", action: "create", payload: {} }),
    });
    expect(postRes.status).toBe(401);

    const exportRes = await fetch(`${BASE}/api/admin/registrations/export`);
    expect(exportRes.status).toBe(401);
  });

  it("validates contact API inputs and persists valid submissions to MongoDB", async () => {
    const badJson = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{bad json",
    });
    expect(badJson.status).toBe(400);

    const invalid = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "A", email: "bad", subject: "x", topic: "General", message: "short" }),
    });
    expect(invalid.status).toBe(400);

    const valid = await fetch(`${BASE}/api/contact`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "QA Test User",
        email: qaEmail,
        subject: "QA automated verification",
        topic: "General",
        message: "Automated test message verifying MongoDB Atlas write and cleanup.",
      }),
    });
    expect(valid.status).toBe(201);
    const json = (await valid.json()) as { mode?: string; message?: { id?: string } };
    expect(json.mode).toBe("mongodb");
    expect(json.message?.id).toBeTruthy();

    if (mongoClient) {
      const db = mongoClient.db(process.env.MONGO_DB_NAME || "buildclub");
      const saved = await db.collection("contact_messages").findOne({ email: qaEmail });
      expect(saved).not.toBeNull();
    }
  });

  it("validates membership API inputs, enforces duplicates, and persists to MongoDB", async () => {
    const invalid = await fetch(`${BASE}/api/memberships`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ full_name: "A" }),
    });
    expect(invalid.status).toBe(400);

    const payload = {
      full_name: "QA Membership Tester",
      email: qaEmail,
      roll_number: qaRoll,
      branch: "CSE",
      year_of_study: "2nd Year",
      primary_track: "Hardware & Robotics",
      skills_or_tools: "Playwright, Vitest, C++",
      why_join: "Testing membership persistence and duplicate roll constraints.",
    };

    const created = await fetch(`${BASE}/api/memberships`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(created.status).toBe(201);
    const createdJson = (await created.json()) as { mode?: string };
    expect(createdJson.mode).toBe("mongodb");

    const duplicate = await fetch(`${BASE}/api/memberships`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    expect(duplicate.status).toBe(409);
  });
});
