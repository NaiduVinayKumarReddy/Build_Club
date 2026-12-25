import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";
import { MongoClient, type Db } from "mongodb";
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

const TEST_PORT = 3105;
const TEST_BASE = `http://localhost:${TEST_PORT}`;
const TEST_DB_NAME = "buildclub_test";

let serverProc: ChildProcess | null = null;
let mongoClient: MongoClient | null = null;
let testDb: Db;

async function waitForServer(url: string, timeoutMs = 20_000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(`${url}/api/auth/me`);
      if (res.ok) return;
    } catch {
      // retry until bound
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`Test server at ${url} did not become ready within ${timeoutMs}ms.`);
}

async function mintCookieForEmail(email: string, name: string, id: string): Promise<string> {
  const secret = process.env.JWT_SECRET?.trim();
  if (!secret || secret.length < 16) {
    throw new Error("JWT_SECRET missing in environment.");
  }
  const jwt = await new SignJWT({
    email: email.trim().toLowerCase(),
    name,
    picture: null,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(id)
    .setIssuer("buildclub-vit")
    .setAudience("buildclub-members")
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(new TextEncoder().encode(secret));
  return `bc_member_jwt=${jwt}`;
}

describe("Tasks 1 & 2: Admin RBAC, Immediate Revocation, Fail-Closed Auth, CSV Sanitization & _test Isolation", () => {
  const superAdminEmail = "26pa5a1212@vishnu.edu.in";
  const adminEmail = `qa-admin-${Date.now()}@vishnu.edu.in`;
  const studentEmail = `qa-student-${Date.now()}@vishnu.edu.in`;

  let superAdminCookie = "";
  let adminCookie = "";
  let studentCookie = "";

  beforeAll(async () => {
    loadEnvLocal();

    // Enforce test DB isolation guard: must end in _test
    if (!TEST_DB_NAME.endsWith("_test")) {
      throw new Error(`Refusing to run API/DB tests against non-test DB "${TEST_DB_NAME}".`);
    }

    const uri = process.env.MONGO_URI?.trim();
    if (!uri) {
      throw new Error("MONGO_URI is required to run API & MongoDB tests.");
    }

    mongoClient = new MongoClient(uri, { serverSelectionTimeoutMS: 8000 });
    await mongoClient.connect();
    testDb = mongoClient.db(TEST_DB_NAME);

    // Ensure clean state inside buildclub_test ONLY
    await Promise.all([
      testDb.collection("users").deleteMany({}),
      testDb.collection("admin_roles").deleteMany({}),
      testDb.collection("events").deleteMany({}),
      testDb.collection("event_registrations").deleteMany({}),
      testDb.collection("membership_applications").deleteMany({}),
      testDb.collection("contact_messages").deleteMany({}),
    ]);

    const now = new Date().toISOString();
    const superId = `usr-super-${randomUUID().slice(0, 8)}`;
    const adminId = `usr-adm-${randomUUID().slice(0, 8)}`;
    const studentId = `usr-stu-${randomUUID().slice(0, 8)}`;

    await testDb.collection("users").insertMany([
      {
        googleId: superId,
        email: superAdminEmail,
        name: "Super Admin",
        picture: null,
        domain: "vishnu.edu.in",
        isActive: true,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      },
      {
        googleId: adminId,
        email: adminEmail,
        name: "Club Editor",
        picture: null,
        domain: "vishnu.edu.in",
        isActive: true,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      },
      {
        googleId: studentId,
        email: studentEmail,
        name: "Normal Student",
        picture: null,
        domain: "vishnu.edu.in",
        isActive: true,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now,
      },
    ]);

    await testDb.collection("admin_roles").insertMany([
      {
        id: `adm-super-${randomUUID().slice(0, 8)}`,
        user_id: superId,
        email: superAdminEmail,
        full_name: "Super Admin",
        role: "super_admin",
        is_active: true,
        created_at: now,
      },
      {
        id: `adm-ed-${randomUUID().slice(0, 8)}`,
        user_id: adminId,
        email: adminEmail,
        full_name: "Club Editor",
        role: "admin",
        is_active: true,
        created_at: now,
      },
    ]);

    superAdminCookie = await mintCookieForEmail(superAdminEmail, "Super Admin", superId);
    adminCookie = await mintCookieForEmail(adminEmail, "Club Editor", adminId);
    studentCookie = await mintCookieForEmail(studentEmail, "Normal Student", studentId);

    const nextBin = path.resolve(process.cwd(), "node_modules/next/dist/bin/next");
    serverProc = spawn(process.execPath, [nextBin, "start", "-p", String(TEST_PORT)], {
      env: {
        ...process.env,
        NODE_ENV: "production",
        MONGO_DB_NAME: TEST_DB_NAME,
        NEXT_PUBLIC_SITE_URL: TEST_BASE,
      },
      stdio: "pipe",
    });

    await waitForServer(TEST_BASE, 25_000);
  }, 35_000);

  afterAll(async () => {
    if (serverProc) {
      serverProc.kill();
      serverProc = null;
    }
    if (testDb) {
      await Promise.all([
        testDb.collection("club_settings").deleteMany({}),
        testDb.collection("users").deleteMany({}),
        testDb.collection("admin_roles").deleteMany({}),
        testDb.collection("events").deleteMany({}),
        testDb.collection("event_registrations").deleteMany({}),
        testDb.collection("membership_applications").deleteMany({}),
        testDb.collection("contact_messages").deleteMany({}),
      ]);
    }
    if (mongoClient) {
      await mongoClient.close();
      mongoClient = null;
    }
  });

  it("denies old password/demo admin login and exposes zero demo fallback", async () => {
    const res = await fetch(`${TEST_BASE}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: "admin-demo@vishnu.edu.in" }),
    });
    expect(res.status).toBe(410);
    expect(res.headers.get("set-cookie")).toBeNull();
  });

  it("enforces 401 for signed-out visitors across all admin endpoints and pages", async () => {
    const getRes = await fetch(`${TEST_BASE}/api/admin/resource`);
    expect(getRes.status).toBe(401);

    const postRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "events", action: "create", payload: {} }),
    });
    expect(postRes.status).toBe(401);

    const csvRes = await fetch(`${TEST_BASE}/api/admin/registrations/export`);
    expect(csvRes.status).toBe(401);

    const dashRes = await fetch(`${TEST_BASE}/admin/dashboard`, { redirect: "manual" });
    expect([307, 308]).toContain(dashRes.status);
    expect(dashRes.headers.get("location")).toContain("/admin/login");
  });

  it("enforces 403 for normal signed-in @vishnu.edu.in students across all admin APIs and pages", async () => {
    const headers = { Cookie: studentCookie };

    const getRes = await fetch(`${TEST_BASE}/api/admin/resource`, { headers });
    expect(getRes.status).toBe(403);

    const postRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify({ resource: "events", action: "create", payload: {} }),
    });
    expect(postRes.status).toBe(403);

    const csvRes = await fetch(`${TEST_BASE}/api/admin/registrations/export`, { headers });
    expect(csvRes.status).toBe(403);

    const adminPageRes = await fetch(`${TEST_BASE}/admin/dashboard`, { headers });
    expect(adminPageRes.status).toBe(403);
  });

  it("allows admins to read/write shared MongoDB data and blocks non-super_admin from managing roles", async () => {
    const adminHeaders = {
      Cookie: adminCookie,
      "Content-Type": "application/json",
    };

    const resList = await fetch(`${TEST_BASE}/api/admin/resource`, {
      headers: { Cookie: adminCookie },
    });
    expect(resList.status).toBe(200);

    // Non-super_admin MUST get 403 on adminRoles mutations
    const addRoleForbidden = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        resource: "adminRoles",
        action: "create",
        payload: {
          email: "other@vishnu.edu.in",
          full_name: "Other",
          role: "admin",
          is_active: true,
        },
      }),
    });
    expect(addRoleForbidden.status).toBe(403);

    // Admin creates a published event -> public /api/registrations reads that exact MongoDB event
    const createEv = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        resource: "events",
        action: "create",
        payload: {
          title: "QA Soldering Sprint",
          slug: "qa-soldering-sprint",
          summary: "Hands-on soldering session inside buildclub_test DB.",
          description: "Detailed description of the hands-on soldering session in test database.",
          category: "Workshop",
          status: "upcoming",
          registration_status: "open",
          event_date_label: "Next Friday 4 PM",
          venue: "Workshop Lab",
          eligibility: "All branches",
          capacity: 40,
          cover_image: "/images/workshop/event-hackathon.webp",
          featured: true,
          is_published: true,
        },
      }),
    });
    expect(createEv.status).toBe(200);
    const evJson = (await createEv.json()) as { data: { id: string } };
    expect(evJson.data.id).toBeTruthy();

    // Register a formula-injection payload via /api/registrations and verify CSV export neutralizes it
    const regRes = await fetch(`${TEST_BASE}/api/registrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: evJson.data.id,
        full_name: "\t=CMD('calc')",
        email: studentEmail,
        roll_number: "23PA1A0599",
        branch: "CSE",
        year_of_study: "2nd Year",
        team_name: " +1+2",
      }),
    });
    expect(regRes.status).toBe(201);

    // Also insert a raw untrimmed registration record with leading \t and \n to test CSV cell neutralization end-to-end
    await testDb.collection("event_registrations").insertOne({
      id: `reg-raw-${randomUUID().slice(0, 8)}`,
      event_id: evJson.data.id,
      event_title: "QA Soldering Sprint",
      full_name: "\tTabOnlyName",
      email: "raw-csv@vishnu.edu.in",
      roll_number: "23PA1A0598",
      branch: "CSE",
      year_of_study: "2nd Year",
      phone: null,
      team_name: "\nNewlineTeam",
      notes: null,
      status: "confirmed",
      created_at: new Date().toISOString(),
    });

    const csvRes = await fetch(`${TEST_BASE}/api/admin/registrations/export`, {
      headers: { Cookie: adminCookie },
    });
    expect(csvRes.status).toBe(200);
    const csvBody = await csvRes.text();
    expect(csvBody).toContain(`"'=CMD('calc')"`);
    expect(csvBody).toContain(`"'+1+2"`);
    expect(csvBody).toContain(`"'\tTabOnlyName"`);
    expect(csvBody).toContain(`"'\nNewlineTeam"`);

    // Public /join page and /admin settings share the exact same MongoDB club_settings document
    const toggleClosed = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        resource: "settings",
        action: "update",
        payload: { membership_open: false },
      }),
    });
    expect(toggleClosed.status).toBe(200);

    const joinClosedHtml = await (await fetch(`${TEST_BASE}/join`)).text();
    expect(joinClosedHtml).toContain("Applications are closed right now.");

    const toggleOpen = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        resource: "settings",
        action: "update",
        payload: { membership_open: true },
      }),
    });
    expect(toggleOpen.status).toBe(200);

    const joinOpenHtml = await (await fetch(`${TEST_BASE}/join`)).text();
    expect(joinOpenHtml).toContain("Membership Application");
  });

  it("allows super_admin to add/remove admins and immediately revokes removed admin access on next request", async () => {
    const targetEmail = `qa-temp-admin-${Date.now()}@vishnu.edu.in`;
    const targetId = `usr-tmp-${randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    await testDb.collection("users").insertOne({
      googleId: targetId,
      email: targetEmail,
      name: "Temp Admin",
      picture: null,
      domain: "vishnu.edu.in",
      isActive: true,
      createdAt: now,
      updatedAt: now,
      lastLoginAt: now,
    });

    const targetCookie = await mintCookieForEmail(targetEmail, "Temp Admin", targetId);

    // Super admin grants admin role
    const grantRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: {
        Cookie: superAdminCookie,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        resource: "adminRoles",
        action: "create",
        payload: {
          email: targetEmail,
          full_name: "Temp Admin",
          role: "admin",
          is_active: true,
        },
      }),
    });
    expect(grantRes.status).toBe(200);
    const granted = (await grantRes.json()) as { data: { id: string } };

    // Temp admin now succeeds with their JWT
    const beforeRevoke = await fetch(`${TEST_BASE}/api/admin/resource`, {
      headers: { Cookie: targetCookie },
    });
    expect(beforeRevoke.status).toBe(200);

    // Super admin removes the temp admin
    const revokeRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: {
        Cookie: superAdminCookie,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        resource: "adminRoles",
        action: "delete",
        id: granted.data.id,
      }),
    });
    expect(revokeRes.status).toBe(200);

    // IMMEDIATELY on next request with the SAME valid 7-day JWT cookie -> 403 Forbidden!
    const afterRevokeApi = await fetch(`${TEST_BASE}/api/admin/resource`, {
      headers: { Cookie: targetCookie },
    });
    expect(afterRevokeApi.status).toBe(403);

    const afterRevokeCsv = await fetch(`${TEST_BASE}/api/admin/registrations/export`, {
      headers: { Cookie: targetCookie },
    });
    expect(afterRevokeCsv.status).toBe(403);

    const afterRevokePage = await fetch(`${TEST_BASE}/admin/dashboard`, {
      headers: { Cookie: targetCookie },
    });
    expect(afterRevokePage.status).toBe(403);
  });
});
