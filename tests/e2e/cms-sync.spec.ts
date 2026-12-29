import { expect, test, type Browser, type Page } from "playwright/test";
import {
  sampleEvent,
  sampleAnnouncement,
  sampleTeamMember,
  startTestServer,
  type TestRole,
  type TestServer,
} from "../helpers/test-server";

let server: TestServer;

async function openAs(browser: Browser, role: TestRole | "visitor", path: string, width = 1440) {
  const context = await browser.newContext({
    baseURL: server.base,
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
  });
  if (role !== "visitor") {
    await context.addCookies([
      { name: "bc_member_jwt", value: server.tokens[role], url: server.base },
    ]);
  }
  const page = await context.newPage();
  // Listen before loading: the live connection can open while the page is still settling
  const live =
    !path.startsWith("/admin")
      ? page.waitForResponse((res) => res.url().endsWith("/api/live") && res.ok())
      : null;
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await live;
  return page;
}

/** Proves that content arrived without a page reload. */
async function markDocument(page: Page) {
  await page.evaluate(() => {
    (window as unknown as { __same: boolean }).__same = true;
  });
  return () => page.evaluate(() => Boolean((window as unknown as { __same?: boolean }).__same));
}

test.beforeAll(async () => {
  server = await startTestServer(3107, "buildclub_e2e_test");
  const sections = Object.fromEntries(
    ["events", "projects", "team", "gallery", "announcements", "activities", "mentors"].map(
      (key) => [key, true]
    )
  );
  await server.cms("admin", { resource: "settings", action: "update", payload: { sections } });
  await server.cms("admin", { resource: "events", action: "create", payload: sampleEvent("bench") });
  await server.cms("admin", {
    resource: "announcements",
    action: "create",
    payload: sampleAnnouncement("lab-hours"),
  });
  await server.cms("admin", {
    resource: "team",
    action: "create",
    payload: sampleTeamMember("Asha Rao"),
  });
});

test.afterAll(async () => {
  await server?.stop();
});

test("team changes made in the CMS reach open pages without a reload", async ({ browser }) => {
  const visitor = await openAs(browser, "visitor", "/team");
  const phone = await openAs(browser, "visitor", "/team", 390);
  const visitorKept = await markDocument(visitor);
  const phoneKept = await markDocument(phone);

  const admin = await openAs(browser, "admin", "/admin/team");
  await admin.getByRole("button", { name: "New team member" }).click();
  const editor = admin.getByRole("dialog");
  await editor.getByLabel("Full Name").fill("Meera Nair");
  await editor.getByLabel("Role Title").fill("Firmware Lead");
  await editor.getByLabel("Skills (comma-separated)").fill("Rust, KiCad");

  // A draft must stay private
  await editor.getByRole("button", { name: "Save draft" }).click();
  await expect(admin.getByText("Saved the team member as a draft.")).toBeVisible();
  await visitor.waitForTimeout(3_000);
  await expect(visitor.getByText("Meera Nair")).toHaveCount(0);

  const row = admin.locator("h2", { hasText: "Meera Nair" }).locator("xpath=ancestor::div[3]");
  await row.getByRole("button", { name: "Publish" }).click();
  await expect(visitor.getByRole("heading", { name: "Meera Nair" }).first()).toBeAttached();
  await expect(phone.getByRole("heading", { name: "Meera Nair" }).first()).toBeAttached();

  await row.getByRole("button", { name: "Edit" }).click();
  await admin.getByRole("dialog").getByLabel("Role Title").fill("Systems Lead");
  await admin.getByRole("dialog").getByRole("button", { name: "Save changes" }).click();
  await expect(visitor.getByText("Systems Lead").first()).toBeAttached();

  await row.getByRole("button", { name: "Archive" }).click();
  await expect(visitor.getByText("Meera Nair")).toHaveCount(0);
  await expect(phone.getByText("Meera Nair")).toHaveCount(0);
  expect(await visitorKept()).toBe(true);
  expect(await phoneKept()).toBe(true);
});

test("live refresh keeps typed text, and a page that was offline catches up", async ({ browser }) => {
  const visitor = await openAs(browser, "student", "/contact");
  const field = visitor.locator("main textarea").first();
  await field.fill("half-written");
  const kept = await markDocument(visitor);

  const setAddress = (address: string) =>
    server.cms("admin", { resource: "settings", action: "update", payload: { address } });

  await setAddress("Lab 12, North Block");
  await expect(visitor.getByText("Lab 12, North Block").first()).toBeAttached();
  await expect(field).toHaveValue("half-written");

  // A dropped connection reconnects and compares revisions
  await visitor.context().setOffline(true);
  await setAddress("Lab 14, South Block");
  await visitor.waitForTimeout(1_000);
  await visitor.context().setOffline(false);
  await expect(visitor.getByText("Lab 14, South Block").first()).toBeAttached({ timeout: 20_000 });
  await expect(field).toHaveValue("half-written");
  expect(await kept()).toBe(true);
});

test("editor reports failures, protects unsaved work and closes with Escape", async ({ browser }) => {
  const admin = await openAs(browser, "editor", "/admin/announcements");
  await expect(admin.getByRole("link", { name: "Members & Resumes" })).toHaveCount(0);
  await expect(admin.getByRole("link", { name: "Settings" })).toHaveCount(0);

  await admin.getByRole("button", { name: "Edit" }).first().click();
  const editor = admin.getByRole("dialog");
  await editor.getByLabel("Title").fill("Renamed entry");

  await admin.route("**/api/admin/resource", (route) => route.abort());
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(editor.getByText("Could not reach the server")).toBeVisible();
  await expect(editor.getByLabel("Title")).toHaveValue("Renamed entry");
  await admin.unroute("**/api/admin/resource");

  await admin.keyboard.press("Escape");
  await expect(editor.getByText("Discard your unsaved changes?")).toBeVisible();
  await editor.getByRole("button", { name: "Keep editing" }).click();

  await admin.context().clearCookies();
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(editor.getByText("Your session has expired")).toBeVisible();
  await editor.getByRole("button", { name: "Cancel" }).click();
  await editor.getByRole("button", { name: "Discard" }).click();
  await expect(admin.getByRole("dialog")).toHaveCount(0);
});

test("answers typed before sign-in come back, and the application is stored", async ({ browser }) => {
  const visitor = await openAs(browser, "visitor", "/join");
  await visitor.getByLabel("Full Name").fill("Asha Rao");
  await visitor.getByLabel("Vishnu Institute Roll Number").fill("23PA1A0999");
  await visitor.getByLabel("Institutional Email").fill("23pa1a0999@vishnu.edu.in");
  await visitor.getByLabel("Branch").selectOption("CIVIL");
  await visitor.getByLabel("Year of Study").selectOption("1st Year");
  await visitor.getByLabel("Primary Studio Track").selectOption("Still Exploring");
  await visitor.getByLabel("Tools, Languages, or Interests").fill("None yet");
  await visitor.getByLabel("What would you like to build").fill("A bridge that reports its own load.");
  await visitor.getByRole("button", { name: "Submit Application" }).click();
  await expect(visitor.getByTestId("login-required-gate")).toBeVisible();
  expect(await server.db.collection("membership_applications").countDocuments()).toBe(0);

  // Google sign-in ends with this cookie and a return to the same page
  await visitor
    .context()
    .addCookies([{ name: "bc_member_jwt", value: server.tokens.student, url: server.base }]);
  await visitor.goto("/join");
  await expect(visitor.getByLabel("Full Name")).toHaveValue("Asha Rao");
  await expect(visitor.getByLabel("Institutional Email")).toHaveValue("qa-student@vishnu.edu.in");
  await visitor.getByRole("button", { name: "Submit Application" }).click();
  await expect(visitor.getByText("Application received")).toBeVisible();

  const saved = await server.db.collection("membership_applications").findOne({});
  expect(saved).toMatchObject({
    full_name: "Asha Rao",
    email: "qa-student@vishnu.edu.in",
    branch: "CIVIL",
    year_of_study: "1st Year",
    primary_track: "Still Exploring",
    status: "pending",
  });
});

test("gallery photos open in a viewer that works from the keyboard", async ({ browser }) => {
  const visitor = await openAs(browser, "visitor", "/gallery");
  const photo = visitor.getByRole("button", { name: /Autonomous Rover Chassis/ });
  await photo.click();
  const viewer = visitor.getByRole("dialog");
  await expect(viewer.getByRole("heading", { name: "Autonomous Rover Chassis" })).toBeVisible();
  await visitor.keyboard.press("ArrowRight");
  await expect(viewer.getByRole("heading", { name: "PCB & Soldering Bench" })).toBeVisible();
  await visitor.keyboard.press("Escape");
  await expect(viewer).toHaveCount(0);
  await expect(photo).toBeFocused();
  await visitor.getByRole("tab", { name: "Hackathons" }).click();
  await expect(photo).toHaveCount(0);
});

test("photos take any category and an event name, and visitors can filter by both", async ({ browser }) => {
  const add = (title: string, category: string, event_name: string) =>
    server.cms("admin", {
      resource: "gallery",
      action: "create",
      payload: {
        title,
        caption: "Taken by the club.",
        category,
        event_name,
        media_url: "/images/event-hackathon.webp",
        is_published: true,
      },
    });
  await add("Older photo", "Workshops", "");

  const admin = await openAs(browser, "admin", "/admin/gallery");
  const editor = admin.getByRole("dialog");
  // The button is on screen a moment before it starts to respond
  const openEditor = () =>
    expect(async () => {
      await admin.getByRole("button", { name: "New photo" }).click({ timeout: 1_000 });
      await expect(editor).toBeVisible({ timeout: 1_000 });
    }).toPass();
  await openEditor();
  await editor.getByLabel("Title").fill("Arena floor");
  await editor.getByLabel("Caption").fill("Two robots in the arena.");
  await editor.getByRole("button", { name: "Hackathon", exact: true }).click();
  await editor.getByLabel("Category").fill("Robot Wars");
  await editor.getByLabel("Event name").fill("NEXORA");
  await editor.getByRole("button", { name: "Publish" }).click();
  await expect(admin.getByRole("heading", { name: "Arena floor" })).toBeVisible();
  expect(await server.db.collection("gallery_items").findOne({ title: "Arena floor" })).toMatchObject({
    category: "Robot Wars",
    event_name: "NEXORA",
    is_published: true,
  });

  // A different spelling joins the category that already exists
  await openEditor();
  await editor.getByLabel("Title").fill("Pit crew");
  await editor.getByLabel("Caption").fill("Repairs between rounds.");
  await editor.getByRole("button", { name: "Hackathon", exact: true }).click();
  await editor.getByLabel("Category").fill("robot  wars");
  await editor.getByLabel("Event name").fill("Lab Open Day");
  await editor.getByRole("button", { name: "Publish" }).click();
  await expect(admin.getByRole("heading", { name: "Pit crew" })).toBeVisible();
  expect((await server.db.collection("gallery_items").findOne({ title: "Pit crew" }))?.category).toBe("Robot Wars");

  // Changing one field leaves the others alone
  const crew = await server.db.collection("gallery_items").findOne({ title: "Pit crew" });
  await server.cms("admin", {
    resource: "gallery",
    action: "update",
    id: crew?.id,
    payload: { caption: "Repairs between two rounds." },
  });
  expect(await server.db.collection("gallery_items").findOne({ id: crew?.id })).toMatchObject({
    caption: "Repairs between two rounds.",
    category: "Robot Wars",
    event_name: "Lab Open Day",
  });

  for (const width of [320, 1280]) {
    const visitor = await openAs(browser, "visitor", "/gallery", width);
    const photo = (name: string) => visitor.getByRole("button", { name: new RegExp(name) });
    await expect(visitor.getByRole("tab")).toHaveText(["All Photos", "Workshops", "Robot Wars"]);
    await visitor.getByRole("tab", { name: "Robot Wars" }).click();
    await expect(visitor.getByRole("tabpanel", { name: "Robot Wars" })).toBeVisible();
    await expect(photo("Older photo")).toHaveCount(0);
    await expect(photo("Pit crew")).toBeVisible();
    await visitor.getByLabel("Event").selectOption("NEXORA");
    await expect(photo("Pit crew")).toHaveCount(0);
    await expect(photo("Arena floor")).toContainText("NEXORA");
    await visitor.getByRole("tab", { name: "Workshops" }).click();
    await visitor.getByRole("button", { name: "Show all photos" }).click();
    await expect(photo("Older photo")).toBeVisible();
    expect(await visitor.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    await visitor.screenshot({ path: `test-results/gallery-${width}.png`, fullPage: true });
  }
});
