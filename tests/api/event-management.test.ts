import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { sampleEvent, startTestServer, type TestRole, type TestServer } from "../helpers/test-server";

let server: TestServer;
const cookie = (role: TestRole) => ({ Cookie: `bc_member_jwt=${server.tokens[role]}` });
const get = (path: string, role?: TestRole) =>
  fetch(`${server.base}${path}`, { headers: role ? cookie(role) : {}, redirect: "manual" });
const html = async (path: string, role?: TestRole) => (await get(path, role)).text();

async function create(slug: string, extra: Record<string, unknown> = {}) {
  const { status, json } = await server.cms("admin", {
    resource: "events",
    action: "create",
    payload: sampleEvent(slug, extra),
  });
  expect(status, JSON.stringify(json)).toBe(200);
  return String(json.data?.id);
}
const update = (id: string, payload: Record<string, unknown>, role: TestRole = "editor") =>
  server.cms(role, { resource: "events", action: "update", id, payload });
const register = (event_id: string) =>
  fetch(`${server.base}/api/registrations`, {
    method: "POST",
    headers: { ...cookie("student"), "Content-Type": "application/json" },
    body: JSON.stringify({ event_id, full_name: "QA student" }),
  });

beforeAll(async () => {
  server = await startTestServer(3109, "buildclub_events_test");
  await server.cms("admin", {
    resource: "settings",
    action: "update",
    payload: { sections: { events: true } },
  });
}, 40_000);

afterAll(async () => {
  await server?.stop();
});

describe("drafts and publishing", () => {
  it("stores an unfinished draft and refuses to publish it until it is complete", async () => {
    const { status, json } = await server.cms("editor", {
      resource: "events",
      action: "create",
      payload: { title: "Half an idea", slug: "half-an-idea", is_published: false },
    });
    expect(status).toBe(200);
    const id = String(json.data?.id);

    const early = await update(id, { is_published: true });
    expect(early.status).toBe(400);
    expect(Object.keys(early.json.fieldErrors as object)).toEqual(
      expect.arrayContaining(["summary", "description", "cover_image", "venue"])
    );
    expect(await html("/events")).not.toContain("Half an idea");

    const done = await update(id, { ...sampleEvent("half-an-idea"), title: "Whole idea" });
    expect(done.status).toBe(200);
    expect(await html("/events/half-an-idea")).toContain("Whole idea");

    // A public event cannot lose what it needs
    expect((await update(id, { cover_image: "" })).status).toBe(400);
  });

  it("lets an older, incomplete public event be edited", async () => {
    const id = await create("legacy");
    await server.db
      .collection("events")
      .updateOne({ id }, { $set: { summary: "Short" }, $unset: { eligibility: "", ends_at: "" } });
    expect((await update(id, { featured: true })).status).toBe(200);
  });

  it("keeps a scheduled event private until its time", async () => {
    const soon = new Date(Date.now() + 3_600_000).toISOString();
    const id = await create("scheduled", { publish_at: soon });
    expect(await html("/events")).not.toContain("Event scheduled");
    expect((await get("/events/scheduled")).status).toBe(404);
    expect(await html("/sitemap.xml")).not.toContain("/events/scheduled");
    expect((await register(id)).status).toBe(404);
    expect(await html("/events/scheduled", "editor")).toContain("Draft preview");

    await update(id, { publish_at: new Date(Date.now() - 1000).toISOString() });
    expect((await get("/events/scheduled")).status).toBe(200);
  });
});

describe("web addresses", () => {
  it("redirects renamed events and refuses duplicates", async () => {
    const id = await create("old-name");
    await create("taken-name");
    const clash = await update(id, { slug: "taken-name" });
    expect(clash.status).toBe(400);
    expect((clash.json.fieldErrors as Record<string, string>).slug).toContain("already uses");

    expect((await update(id, { slug: "new-name" })).status).toBe(200);
    const res = await get("/events/old-name");
    expect(res.status).toBe(308);
    expect(res.headers.get("location")).toContain("/events/new-name");
    // The redirect list is the server's business
    await update(id, { previous_slugs: [] });
    expect((await server.db.collection("events").findOne({ id }))?.previous_slugs).toEqual(["old-name"]);
  });
});

describe("registration rules", () => {
  it("applies opening dates, closing dates and events without registration", async () => {
    const hour = 3_600_000;
    const iso = (offset: number) => new Date(Date.now() + offset).toISOString();
    const cases: Array<[string, Record<string, unknown>, number]> = [
      ["not-open", { registration_opens_at: iso(hour) }, 400],
      ["over", { registration_closes_at: iso(-hour) }, 400],
      ["walk-in", { registration_enabled: false }, 400],
      ["unlimited", { capacity: null, registration_closes_at: iso(hour) }, 201],
    ];
    for (const [slug, extra, status] of cases) {
      const id = await create(slug, extra);
      expect((await register(id)).status, slug).toBe(status);
      expect((await get(`/events/${slug}`)).status).toBe(200);
    }
    const backwards = await server.cms("admin", {
      resource: "events",
      action: "create",
      payload: sampleEvent("backwards-reg", {
        registration_opens_at: iso(hour),
        registration_closes_at: iso(-hour),
      }),
    });
    expect(backwards.status).toBe(400);
  });

  it("shows the online link only to confirmed participants", async () => {
    const link = "https://meet.example/secret-room";
    const id = await create("webinar", { mode: "online", venue: "Online", meeting_url: link });
    expect((await register(id)).status).toBe(201);
    for (const path of ["/", "/events", "/activities", "/events/webinar"]) {
      expect(await html(path), path).not.toContain("secret-room");
      expect(await html(path, "student"), path).not.toContain("secret-room");
    }
    const reg = await server.db.collection("event_registrations").findOne({ event_id: id });
    await server.cms("moderator", {
      resource: "registrations",
      action: "update",
      id: reg?.id,
      payload: { status: "confirmed" },
    });
    expect(await html("/events/webinar", "student")).toContain("secret-room");
    expect(await html("/events/webinar")).not.toContain("secret-room");
  });
});

describe("media library", () => {
  it("resizes uploads for the page, lists where they are used and protects used images", async () => {
    const photo = await sharp({
      create: { width: 2000, height: 1500, channels: 3, background: "#335544" },
    })
      .jpeg()
      .toBuffer();
    const upload = async () => {
      const form = new FormData();
      form.append("folder", "events");
      form.append("file", new Blob([new Uint8Array(photo)], { type: "image/jpeg" }), "bench.jpg");
      const res = await fetch(`${server.base}/api/admin/upload`, {
        method: "POST",
        headers: cookie("editor"),
        body: form,
      });
      return (await res.json()) as { id: string; url: string };
    };
    const [used, unused] = [await upload(), await upload()];
    await create("with-photo", {
      gallery: [{ id: "p1", url: used.url, caption: "Bench", alt: "" }],
    });

    const small = await fetch(
      `${server.base}/_next/image?url=${encodeURIComponent(used.url)}&w=640&q=75`,
      { headers: { Accept: "image/webp" } }
    );
    expect(small.status).toBe(200);
    expect((await sharp(Buffer.from(await small.arrayBuffer())).metadata()).width).toBe(640);

    expect((await get("/api/admin/upload")).status).toBe(401);
    expect((await get("/api/admin/upload", "moderator")).status).toBe(403);
    const { items } = (await (await get("/api/admin/upload", "editor")).json()) as {
      items: Array<{ id: string; usedIn: string[] }>;
    };
    expect(items.find((i) => i.id === used.id)?.usedIn).toEqual(["Event with-photo"]);
    expect(items.find((i) => i.id === unused.id)?.usedIn).toEqual([]);

    const remove = (id: string, role: TestRole) =>
      fetch(`${server.base}/api/admin/upload?id=${id}`, { method: "DELETE", headers: cookie(role) });
    expect((await remove(unused.id, "moderator")).status).toBe(403);
    expect((await remove(used.id, "editor")).status).toBe(409);
    expect((await remove(unused.id, "editor")).status).toBe(200);
    expect((await get(used.url)).status).toBe(200);
    expect((await get(unused.url)).status).toBe(404);
  });
});
