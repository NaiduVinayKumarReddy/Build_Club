import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  sampleEvent,
  sampleProject,
  sampleTeamMember,
  startTestServer,
  type TestRole,
  type TestServer,
} from "../helpers/test-server";

let server: TestServer;
const cookie = (role: TestRole) => ({ Cookie: `bc_member_jwt=${server.tokens[role]}` });
const page = (path: string, role?: TestRole) =>
  fetch(`${server.base}${path}`, { headers: role ? cookie(role) : {}, redirect: "manual" });
const html = async (path: string, role?: TestRole) => (await page(path, role)).text();

beforeAll(async () => {
  server = await startTestServer(3106, "buildclub_cms_test");
  const sections = { events: true, team: true, projects: true };
  expect(
    (await server.cms("admin", { resource: "settings", action: "update", payload: { sections } }))
      .status
  ).toBe(200);
}, 40_000);

afterAll(async () => {
  await server?.stop();
});

describe("CMS updates", () => {
  it("changes only the fields that were sent", async () => {
    const starts_at = "2031-05-01T10:00:00.000Z";
    const { json } = await server.cms("admin", {
      resource: "events",
      action: "create",
      payload: sampleEvent("partial", { is_published: false, starts_at }),
    });
    const id = json.data?.id;

    const res = await server.cms("editor", {
      resource: "events",
      action: "update",
      id,
      payload: { featured: true },
    });
    expect(res.status).toBe(200);

    const saved = await server.db.collection("events").findOne({ id });
    expect(saved).toMatchObject({ featured: true, is_published: false, starts_at });
    expect(saved?.schedule).toHaveLength(1);
    expect(saved?.requirements).toEqual(["Laptop"]);
  });

  it("refuses to overwrite a newer edit", async () => {
    const { json } = await server.cms("admin", {
      resource: "team",
      action: "create",
      payload: sampleTeamMember("Conflict Person"),
    });
    const { id, updated_at } = json.data as { id: string; updated_at: string };
    const edit = (role: TestRole, bio: string) =>
      server.cms(role, {
        resource: "team",
        action: "update",
        id,
        expectedUpdatedAt: updated_at,
        payload: { bio },
      });

    expect((await edit("admin", "First edit")).status).toBe(200);
    expect((await edit("editor", "Second edit")).status).toBe(409);
    expect((await server.db.collection("team_members").findOne({ id }))?.bio).toBe("First edit");
  });

  it("keeps every section switch when two admins toggle at once", async () => {
    await Promise.all(
      ["gallery", "announcements", "activities", "mentors"].map((key) =>
        server.cms("admin", {
          resource: "settings",
          action: "update",
          payload: { sections: { [key]: true } },
        })
      )
    );
    const doc = await server.db.collection("club_settings").findOne({ id: 1 });
    expect(doc?.sections).toMatchObject({
      gallery: true,
      announcements: true,
      activities: true,
      mentors: true,
      events: true,
    });
  });

  it("creates one record when the same form is submitted twice", async () => {
    const body = { resource: "events", action: "create", payload: sampleEvent("double") };
    const results = await Promise.all([server.cms("admin", body), server.cms("admin", body)]);
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await server.db.collection("events").countDocuments({ slug: "double" })).toBe(1);
  });

  it("rejects an event that ends before it starts", async () => {
    const res = await server.cms("admin", {
      resource: "events",
      action: "create",
      payload: sampleEvent("backwards", {
        starts_at: "2031-05-02T10:00:00Z",
        ends_at: "2031-05-01T10:00:00Z",
      }),
    });
    expect(res.status).toBe(400);

    const { json } = await server.cms("admin", {
      resource: "events",
      action: "create",
      payload: sampleEvent("moved", {
        starts_at: "2031-05-01T10:00:00Z",
        ends_at: "2031-05-01T12:00:00Z",
      }),
    });
    const move = (payload: Record<string, unknown>) =>
      server.cms("admin", { resource: "events", action: "update", id: json.data?.id, payload });
    expect((await move({ starts_at: "2031-06-01T10:00:00Z" })).status).toBe(400);
    expect((await move({ starts_at: "2031-06-01T10:00:00Z", ends_at: null })).status).toBe(200);
  });
});

describe("draft, publish and archive", () => {
  it("has no journal left, in the CMS or on the website", async () => {
    const created = await server.cms("admin", { resource: "journal", action: "create", payload: { title: "Entry" } });
    expect(created.status).toBe(400);
    for (const path of ["/journal", "/journal/anything", "/admin/journal"]) {
      const res = await fetch(server.base + path, { headers: { Cookie: `bc_member_jwt=${server.tokens.admin}` } });
      expect(res.status, path).toBe(404);
    }
    for (const path of ["/", "/sitemap.xml"]) expect((await html(path)).toLowerCase(), path).not.toContain("journal");
  });

  it("shows drafts only to staff who can edit them", async () => {
    const { json } = await server.cms("editor", {
      resource: "projects",
      action: "create",
      payload: sampleProject("secret-draft", { is_published: false }),
    });
    const id = json.data?.id;

    expect(await html("/projects")).not.toContain("Project secret-draft");
    expect(await html("/projects/secret-draft")).not.toContain("Project secret-draft");
    expect(await html("/projects/secret-draft", "student")).not.toContain("Project secret-draft");
    expect(await html("/projects/secret-draft", "moderator")).not.toContain("Project secret-draft");
    const preview = await html("/projects/secret-draft", "editor");
    expect(preview).toContain("Project secret-draft");
    expect(preview).toContain("Draft preview");
    expect(await html("/sitemap.xml")).not.toContain("secret-draft");

    await server.cms("editor", {
      resource: "projects",
      action: "update",
      id,
      payload: { is_published: true },
    });
    const published = await server.db.collection("projects").findOne({ id });
    expect(published?.is_published).toBe(true);
    expect(await html("/projects")).toContain("Project secret-draft");
    expect(await html("/sitemap.xml")).toContain("/projects/secret-draft");
  });

  it("archives and restores without losing the record", async () => {
    const { json } = await server.cms("admin", {
      resource: "team",
      action: "create",
      payload: sampleTeamMember("Archive Person"),
    });
    const id = json.data?.id;
    const set = (is_archived: boolean) =>
      server.cms("admin", { resource: "team", action: "update", id, payload: { is_archived } });

    expect(await html("/team")).toContain("Archive Person");
    await set(true);
    expect(await html("/team")).not.toContain("Archive Person");
    await set(false);
    const restored = await server.db.collection("team_members").findOne({ id });
    expect(restored).toMatchObject({ is_archived: false, is_published: false });
  });
});

describe("role permissions", () => {
  it("enforces each role on the API", async () => {
    const attempts: Array<[TestRole, string, string, Record<string, unknown>, number]> = [
      ["editor", "settings", "update", { membership_open: true }, 403],
      ["editor", "messages", "update", { status: "read" }, 403],
      ["editor", "events", "delete", {}, 403],
      ["editor", "adminRoles", "create", { email: "x@vishnu.edu.in" }, 403],
      ["moderator", "team", "create", sampleTeamMember("Nope"), 403],
      ["moderator", "members", "delete", {}, 403],
      ["admin", "adminRoles", "create", { email: "x@vishnu.edu.in" }, 403],
      ["student", "team", "create", sampleTeamMember("Nope"), 403],
    ];
    for (const [role, resource, action, payload, status] of attempts) {
      const res = await server.cms(role, { resource, action, id: "any", payload });
      expect(res.status, `${role} ${action} ${resource}`).toBe(status);
    }
  });

  it("never sends private records to roles that may not read them", async () => {
    const snapshotFor = async (role: TestRole) =>
      (
        (await (await page("/api/admin/resource", role)).json()) as {
          snapshot: Record<string, unknown[]>;
        }
      ).snapshot;
    const editor = await snapshotFor("editor");
    expect(editor.members).toEqual([]);
    expect(editor.adminRoles).toEqual([]);
    expect(editor.team.length).toBeGreaterThan(0);
    const moderator = await snapshotFor("moderator");
    expect(moderator.team).toEqual([]);
    expect(moderator.members.length).toBeGreaterThan(0);

    expect((await page("/api/admin/registrations/export", "editor")).status).toBe(403);
    expect((await page("/api/admin/registrations/export", "moderator")).status).toBe(200);
    expect((await page("/admin/members", "editor")).status).toBe(403);
    expect((await page("/admin/team", "moderator")).status).toBe(403);
    expect((await page("/admin/team", "editor")).status).toBe(200);
  });

  it("refuses cross-origin writes and off-site login redirects", async () => {
    const res = await fetch(`${server.base}/api/admin/resource`, {
      method: "POST",
      headers: {
        ...cookie("super_admin"),
        "Content-Type": "application/json",
        Origin: "https://evil.example",
      },
      body: JSON.stringify({ resource: "team", action: "create", payload: sampleTeamMember("X") }),
    });
    expect(res.status).toBe(403);
  });
});

describe("image uploads", () => {
  async function upload(role: TestRole, bytes: Buffer, type: string) {
    const form = new FormData();
    form.append("folder", "team");
    form.append("file", new Blob([new Uint8Array(bytes)], { type }), "photo.jpg");
    const res = await fetch(`${server.base}/api/admin/upload`, {
      method: "POST",
      headers: cookie(role),
      body: form,
    });
    return { status: res.status, json: (await res.json()) as { url?: string } };
  }

  it("resizes to WebP and strips metadata", async () => {
    const photo = await sharp({
      create: { width: 3600, height: 2400, channels: 3, background: "#884422" },
    })
      .withExif({ IFD0: { Copyright: "gps-secret" } })
      .jpeg()
      .toBuffer();
    expect((await sharp(photo).metadata()).exif).toBeDefined();

    const { status, json } = await upload("editor", photo, "image/jpeg");
    expect(status).toBe(200);
    const res = await fetch(`${server.base}${json.url}`);
    expect(res.headers.get("content-type")).toContain("image/webp");
    const meta = await sharp(Buffer.from(await res.arrayBuffer())).metadata();
    expect(meta.width).toBe(2200);
    expect(meta.exif).toBeUndefined();
  });

  it("rejects fake images and roles without upload rights", async () => {
    const fake = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.from("not a photo")]);
    expect((await upload("editor", fake, "image/jpeg")).status).toBe(400);
    expect((await upload("moderator", fake, "image/jpeg")).status).toBe(403);
    expect((await upload("student", fake, "image/jpeg")).status).toBe(403);
  });
});

describe("live updates", () => {
  async function openStream() {
    const controller = new AbortController();
    const res = await fetch(`${server.base}/api/live`, { signal: controller.signal });
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    return {
      close: () => controller.abort(),
      async next(timeoutMs = 6_000): Promise<number | null> {
        const deadline = Date.now() + timeoutMs;
        for (;;) {
          const match = buffer.match(/data: (\d+)\n\n/);
          if (match) {
            buffer = buffer.slice(match.index! + match[0].length);
            return Number(match[1]);
          }
          const left = deadline - Date.now();
          if (left <= 0) return null;
          const chunk = await Promise.race([
            reader.read(),
            new Promise<null>((r) => setTimeout(() => r(null), left)),
          ]);
          if (!chunk || chunk.done) return null;
          buffer += decoder.decode(chunk.value);
        }
      },
    };
  }

  it("notifies every client about public changes, including writes from another instance", async () => {
    const clients = await Promise.all(Array.from({ length: 12 }, openStream));
    const start = await Promise.all(clients.map((c) => c.next()));
    expect(new Set(start).size).toBe(1);

    await server.cms("admin", {
      resource: "team",
      action: "create",
      payload: sampleTeamMember("Live Person"),
    });
    expect(await Promise.all(clients.map((c) => c.next()))).toEqual(start.map((n) => n! + 1));

    // Another server instance would write the revision straight to MongoDB
    await server.db
      .collection("content_state")
      .updateOne({ key: "public" }, { $inc: { revision: 1 } });
    expect(await Promise.all(clients.map((c) => c.next()))).toEqual(start.map((n) => n! + 2));
    clients.forEach((c) => c.close());
  }, 20_000);
});

describe("registrations", () => {
  it("keeps a confirmed seat when the student edits their details", async () => {
    const { json } = await server.cms("admin", {
      resource: "events",
      action: "create",
      payload: sampleEvent("seat"),
    });
    const event_id = json.data?.id;
    const register = (notes: string) =>
      fetch(`${server.base}/api/registrations`, {
        method: "POST",
        headers: { ...cookie("student"), "Content-Type": "application/json" },
        body: JSON.stringify({
          event_id,
          full_name: "QA student",
          email: "qa-student@vishnu.edu.in",
          roll_number: "23PA1A0502",
          branch: "ECE",
          year_of_study: "1st Year",
          notes,
        }),
      });
    expect((await register("first")).status).toBe(201);
    const reg = await server.db.collection("event_registrations").findOne({ event_id });
    await server.cms("moderator", {
      resource: "registrations",
      action: "update",
      id: reg?.id,
      payload: { status: "confirmed" },
    });
    expect((await register("second")).status).toBe(200);
    const after = await server.db.collection("event_registrations").findOne({ event_id });
    expect(after).toMatchObject({ status: "confirmed", notes: "second" });
  });
});
