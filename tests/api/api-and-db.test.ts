import { spawn, type ChildProcess } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { SignJWT } from "jose";
import sharp from "sharp";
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
      testDb.collection("club_settings").deleteMany({}),
      testDb.collection("users").deleteMany({}),
      testDb.collection("member_files").deleteMany({}),
      testDb.collection("cms_media").deleteMany({}),
      testDb.collection("team_members").deleteMany({}),
      testDb.collection("gallery_items").deleteMany({}),
      testDb.collection("cms_components").deleteMany({}),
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
        googlePicture: "https://lh3.googleusercontent.com/qa-default-avatar",
        picture: "https://lh3.googleusercontent.com/qa-default-avatar",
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
        testDb.collection("member_files").deleteMany({}),
        testDb.collection("cms_components").deleteMany({}),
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
  }, 15_000);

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

    // Unauthenticated submissions MUST fail closed with 401
    expect(
      (
        await fetch(`${TEST_BASE}/api/registrations`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event_id: "any" }),
        })
      ).status
    ).toBe(401);
    expect(
      (
        await fetch(`${TEST_BASE}/api/memberships`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        })
      ).status
    ).toBe(401);
    expect(
      (
        await fetch(`${TEST_BASE}/api/contact`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        })
      ).status
    ).toBe(401);

    // Admin creates a published event with custom registration fields -> public /api/registrations enforces them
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
          cover_image: "/images/event-hackathon.webp",
          custom_fields: [
            {
              id: "lab_kit",
              label: "Hardware Kit Preference",
              type: "select",
              required: true,
              options: ["ESP32 Starter", "Soldering Iron"],
            },
          ],
          featured: true,
          is_published: true,
        },
      }),
    });
    expect(createEv.status).toBe(200);
    const evJson = (await createEv.json()) as { data: { id: string } };
    expect(evJson.data.id).toBeTruthy();

    // Authenticated registration missing required custom field -> 400
    const missingCustomRes = await fetch(`${TEST_BASE}/api/registrations`, {
      method: "POST",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: evJson.data.id,
        full_name: "Normal Student",
        email: studentEmail,
      }),
    });
    expect(missingCustomRes.status).toBe(400);

    // Authenticated registration with formula-injection payload + custom response -> 201, starts pending, auto-derives roll number
    const regRes = await fetch(`${TEST_BASE}/api/registrations`, {
      method: "POST",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: evJson.data.id,
        full_name: "\t=CMD('calc')",
        email: studentEmail,
        team_name: " +1+2",
        custom_responses: {
          lab_kit: "ESP32 Starter",
        },
      }),
    });
    expect(regRes.status).toBe(201);
    const createdRegJson = (await regRes.json()) as {
      replaced: boolean;
      registration: { id: string; status: string; roll_number: string };
    };
    expect(createdRegJson.replaced).toBe(false);
    expect(createdRegJson.registration.status).toBe("pending");
    expect(createdRegJson.registration.roll_number).toBe(studentEmail.split("@")[0].toUpperCase());

    // Re-submitting the SAME event replaces the existing registration (200) instead of creating a duplicate
    const replaceRegRes = await fetch(`${TEST_BASE}/api/registrations`, {
      method: "POST",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        event_id: evJson.data.id,
        full_name: "\t=CMD('calc')",
        email: studentEmail,
        team_name: " +1+2",
        notes: "Updated hardware choice",
        custom_responses: {
          lab_kit: "Soldering Iron",
        },
      }),
    });
    expect(replaceRegRes.status).toBe(200);
    const replacedRegJson = (await replaceRegRes.json()) as {
      replaced: boolean;
      registration: { id: string; status: string; custom_responses?: Record<string, string> };
    };
    expect(replacedRegJson.replaced).toBe(true);
    expect(replacedRegJson.registration.id).toBe(createdRegJson.registration.id);
    expect(replacedRegJson.registration.status).toBe("pending");
    expect(replacedRegJson.registration.custom_responses?.lab_kit).toBe("Soldering Iron");

    const studentRegsCount = await testDb
      .collection("event_registrations")
      .countDocuments({ event_id: evJson.data.id, email: studentEmail });
    expect(studentRegsCount).toBe(1);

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
    expect(csvBody).toContain("Hardware Kit Preference");
    expect(csvBody).toContain("Soldering Iron");

    // Deleting the event in admin CMS MUST cascade-delete all associated event registrations
    const delEvRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        resource: "events",
        action: "delete",
        id: evJson.data.id,
      }),
    });
    expect(delEvRes.status).toBe(200);
    expect(
      await testDb.collection("event_registrations").countDocuments({ event_id: evJson.data.id })
    ).toBe(0);

    // Legacy blog resource in admin API must be rejected (400)
    const blogRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        resource: "blog",
        action: "create",
        payload: { title: "Should fail" },
      }),
    });
    expect(blogRes.status).toBe(400);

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

    const stoppedSubmitRes = await fetch(`${TEST_BASE}/api/memberships`, {
      method: "POST",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: "Normal Student",
        email: studentEmail,
        primary_track: "Hardware & Robotics",
        skills_or_tools: "KiCad",
        why_join: "Trying to apply while membership intake is stopped.",
      }),
    });
    expect(stoppedSubmitRes.status).toBe(403);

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
  }, 20_000);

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
  }, 15_000);

  it("supports member profiles (auto roll number), LinkedIn, membership replace-on-resubmit, avatar/resume RBAC, and CMS components", async () => {
    // 1. Profile API requires authentication
    expect((await fetch(`${TEST_BASE}/api/profile`)).status).toBe(401);

    // 2. Student sets LinkedIn + bio; rollNumber is derived automatically from @vishnu.edu.in email
    const putProfile = await fetch(`${TEST_BASE}/api/profile`, {
      method: "PUT",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        linkedinUrl: "https://www.linkedin.com/in/sparky-builder",
        bio: "Robotics and PCB tinkerer.",
      }),
    });
    expect(putProfile.status).toBe(200);
    const meJson = (await (
      await fetch(`${TEST_BASE}/api/auth/me`, { headers: { Cookie: studentCookie } })
    ).json()) as {
      authenticated: boolean;
      user: { rollNumber: string; linkedinUrl: string; name: string };
    };
    expect(meJson.authenticated).toBe(true);
    expect(meJson.user.rollNumber).toBe(studentEmail.split("@")[0].toUpperCase());
    expect(meJson.user.linkedinUrl).toBe("https://www.linkedin.com/in/sparky-builder");

    // 2b. Membership application starts in pending status and replaces existing row on re-submit (no duplicate)
    const appRes1 = await fetch(`${TEST_BASE}/api/memberships`, {
      method: "POST",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: "Normal Student",
        email: studentEmail,
        primary_track: "Hardware & Robotics",
        branch: "ECE",
        year_of_study: "2nd Year",
        skills_or_tools: "KiCad, ESP32",
        why_join: "Building robotics kits and circuit boards.",
      }),
    });
    expect(appRes1.status).toBe(201);
    const appJson1 = (await appRes1.json()) as {
      replaced: boolean;
      application: { id: string; status: string; roll_number: string };
    };
    expect(appJson1.replaced).toBe(false);
    expect(appJson1.application.status).toBe("pending");
    expect(appJson1.application.roll_number).toBe(studentEmail.split("@")[0].toUpperCase());

    const appRes2 = await fetch(`${TEST_BASE}/api/memberships`, {
      method: "POST",
      headers: { Cookie: studentCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        full_name: "Normal Student",
        email: studentEmail,
        primary_track: "IoT & Embedded Systems",
        skills_or_tools: "STM32, CAN bus",
        why_join: "Updated track choice for embedded telemetry systems.",
      }),
    });
    expect(appRes2.status).toBe(200);
    const appJson2 = (await appRes2.json()) as {
      replaced: boolean;
      application: {
        id: string;
        status: string;
        primary_track: string;
        branch: string;
        year_of_study: string;
      };
    };
    expect(appJson2.replaced).toBe(true);
    expect(appJson2.application.id).toBe(appJson1.application.id);
    expect(appJson2.application.status).toBe("pending");
    expect(appJson2.application.primary_track).toBe("IoT & Embedded Systems");
    // A client that leaves these out must not erase them
    expect(appJson2.application.branch).toBe("ECE");
    expect(appJson2.application.year_of_study).toBe("2nd Year");
    expect(
      await testDb.collection("membership_applications").countDocuments({ email: studentEmail })
    ).toBe(1);

    // 3. Upload valid PNG avatar + PDF resume -> verify resume access control
    const pngBytes = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
      0x49, 0x48, 0x44, 0x52,
    ]);
    const avatarForm = new FormData();
    avatarForm.append("kind", "avatar");
    avatarForm.append("file", new Blob([pngBytes], { type: "image/png" }), "avatar.png");
    const avatarUp = await fetch(`${TEST_BASE}/api/profile/upload`, {
      method: "POST",
      headers: { Cookie: studentCookie },
      body: avatarForm,
    });
    expect(avatarUp.status).toBe(200);
    const avatarData = (await avatarUp.json()) as {
      fileId: string;
      profile: { picture: string; customPictureFileId: string | null };
    };
    expect(avatarData.profile.customPictureFileId).toBe(avatarData.fileId);
    expect((await fetch(`${TEST_BASE}/api/profile/files/${avatarData.fileId}`)).status).toBe(200);

    // Removing custom profile picture restores Google default profile picture
    const avatarDel = await fetch(`${TEST_BASE}/api/profile/upload?kind=avatar`, {
      method: "DELETE",
      headers: { Cookie: studentCookie },
    });
    expect(avatarDel.status).toBe(200);
    const avatarDelJson = (await avatarDel.json()) as {
      profile: { picture: string | null; customPictureFileId: string | null };
    };
    expect(avatarDelJson.profile.customPictureFileId).toBeNull();
    expect(avatarDelJson.profile.picture).toBe("https://lh3.googleusercontent.com/qa-default-avatar");
    expect((await fetch(`${TEST_BASE}/api/profile/files/${avatarData.fileId}`)).status).toBe(404);

    const pdfBytes = Buffer.from("%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF");
    const resumeForm = new FormData();
    resumeForm.append("kind", "resume");
    resumeForm.append("file", new Blob([pdfBytes], { type: "application/pdf" }), "resume.pdf");
    const resumeUp = await fetch(`${TEST_BASE}/api/profile/upload`, {
      method: "POST",
      headers: { Cookie: studentCookie },
      body: resumeForm,
    });
    expect(resumeUp.status).toBe(200);
    const resumeData = (await resumeUp.json()) as { fileId: string };

    // Unauthenticated -> 401; owner -> 200; admin -> 200
    expect((await fetch(`${TEST_BASE}/api/profile/files/${resumeData.fileId}`)).status).toBe(401);
    expect(
      (
        await fetch(`${TEST_BASE}/api/profile/files/${resumeData.fileId}`, {
          headers: { Cookie: studentCookie },
        })
      ).status
    ).toBe(200);
    expect(
      (
        await fetch(`${TEST_BASE}/api/profile/files/${resumeData.fileId}`, {
          headers: { Cookie: adminCookie },
        })
      ).status
    ).toBe(200);

    // 4. CMS custom component lifecycle: create -> visible on / -> hide -> removed from / -> delete
    const createCmp = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "components",
        action: "create",
        payload: {
          name: "QA Home Notice",
          component_type: "banner",
          target_page: "home",
          target_slot: "top",
          display_order: 1,
          is_visible: true,
          eyebrow: "CMS TEST",
          title: "QA_CMS_BANNER_LIVE",
          subtitle: "Rendered dynamically from MongoDB cms_components.",
          body: "",
        },
      }),
    });
    expect(createCmp.status).toBe(200);
    const cmpJson = (await createCmp.json()) as { data: { id: string } };
    expect(await (await fetch(`${TEST_BASE}/`)).text()).toContain("QA_CMS_BANNER_LIVE");

    await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "components",
        action: "update",
        id: cmpJson.data.id,
        payload: { is_visible: false },
      }),
    });
    expect(await (await fetch(`${TEST_BASE}/`)).text()).not.toContain("QA_CMS_BANNER_LIVE");

    await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "components",
        action: "delete",
        id: cmpJson.data.id,
      }),
    });

    // 5. Admin CMS Media upload (gallery/team) RBAC + public serving + creating gallery & team with uploaded image or external URL
    const cmsFormUnauth = new FormData();
    cmsFormUnauth.append("folder", "gallery");
    cmsFormUnauth.append("file", new Blob([pngBytes], { type: "image/png" }), "gallery.png");
    expect(
      (
        await fetch(`${TEST_BASE}/api/admin/upload`, {
          method: "POST",
          body: cmsFormUnauth,
        })
      ).status
    ).toBe(401);

    const cmsFormStu = new FormData();
    cmsFormStu.append("folder", "gallery");
    cmsFormStu.append("file", new Blob([pngBytes], { type: "image/png" }), "gallery.png");
    expect(
      (
        await fetch(`${TEST_BASE}/api/admin/upload`, {
          method: "POST",
          headers: { Cookie: studentCookie },
          body: cmsFormStu,
        })
      ).status
    ).toBe(403);

    const cmsFormAdmin = new FormData();
    cmsFormAdmin.append("folder", "gallery");
    // Uploads are decoded and re-encoded, so this one must be a complete image
    const realPng = await sharp({
      create: { width: 8, height: 8, channels: 3, background: "#884422" },
    })
      .png()
      .toBuffer();
    cmsFormAdmin.append("file", new Blob([new Uint8Array(realPng)], { type: "image/png" }), "gallery.png");
    const uploadRes = await fetch(`${TEST_BASE}/api/admin/upload`, {
      method: "POST",
      headers: { Cookie: adminCookie },
      body: cmsFormAdmin,
    });
    expect(uploadRes.status).toBe(200);
    const uploadJson = (await uploadRes.json()) as { url: string; id: string };
    expect(uploadJson.url).toMatch(/^\/api\/media\/media-/);

    const mediaServeRes = await fetch(`${TEST_BASE}${uploadJson.url}`);
    expect(mediaServeRes.status).toBe(200);
    expect(mediaServeRes.headers.get("content-type")).toBe("image/webp");

    const createGalleryRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "gallery",
        action: "create",
        payload: {
          title: "QA Uploaded Bench Photo",
          caption: "Testing local computer upload in CMS Gallery.",
          category: "Workshops",
          media_type: "image",
          media_url: uploadJson.url,
          captured_label: "QA Test",
          aspect_ratio: "landscape",
          featured: false,
          is_published: true,
        },
      }),
    });
    expect(createGalleryRes.status).toBe(200);

    const createTeamRes = await fetch(`${TEST_BASE}/api/admin/resource`, {
      method: "POST",
      headers: { Cookie: adminCookie, "Content-Type": "application/json" },
      body: JSON.stringify({
        resource: "team",
        action: "create",
        payload: {
          name: "QA Team Lead",
          role: "Robotics Coordinator",
          group_type: "executive",
          working_group: "Core Studio",
          branch: "ECE",
          year_label: "3rd Year",
          bio: "Hardware team coordinator.",
          avatar_url: uploadJson.url,
          display_order: 1,
          is_published: true,
        },
      }),
    });
    expect(createTeamRes.status).toBe(200);
  }, 20_000);
});
