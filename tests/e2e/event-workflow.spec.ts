import sharp from "sharp";
import { expect, test, type Browser, type Page } from "playwright/test";
import { sampleEvent, startTestServer, type TestRole, type TestServer } from "../helpers/test-server";

let server: TestServer;
const problems: string[] = [];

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
  page.on("pageerror", (err) => problems.push(`${path}: ${err.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") problems.push(`${path}: ${msg.text()}`);
  });
  await page.goto(path);
  return page;
}

const photo = async (name: string, background: string) => ({
  name,
  mimeType: "image/jpeg",
  buffer: await sharp({ create: { width: 1600, height: 1200, channels: 3, background } })
    .jpeg()
    .toBuffer(),
});
const section = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Event sections" }).getByRole("button", { name }).click();
const istInput = (offsetHours: number) =>
  new Date(Date.now() + offsetHours * 3_600_000 + 330 * 60_000).toISOString().slice(0, 16);

test.beforeAll(async () => {
  server = await startTestServer(3110, "buildclub_workflow_test");
  await server.cms("admin", {
    resource: "settings",
    action: "update",
    payload: { sections: { events: true } },
  });
});

test.afterAll(async () => {
  await server?.stop();
});

test("an event goes from draft to published, registered, past, archived and deleted", async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const admin = await openAs(browser, "admin", "/admin/dashboard");
  await admin.getByRole("link", { name: "New event" }).click();
  const editor = admin.getByRole("dialog", { name: /New event|Edit event/ });

  // Publishing too early points at what is missing
  await editor.getByRole("textbox", { name: "Event title" }).fill("Rover Build Night");
  await editor.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(editor.getByRole("alert").filter({ hasText: "need attention" })).toBeVisible();
  await expect(editor.getByText("Summary needs at least 10 characters.")).toBeVisible();

  // A draft needs nothing but a title
  await editor.getByRole("button", { name: "Save draft" }).click();
  await expect(editor.getByText(/All changes saved/)).toBeVisible();

  await editor.getByRole("textbox", { name: "Short summary" }).fill("Build and drive a small rover in one evening.");
  await editor
    .getByRole("textbox", { name: "Full description" })
    .fill("Teams assemble a chassis.\n\nThen they race it across the lab.");
  await section(admin, "Date and time");
  await editor.getByLabel("Starts").fill(istInput(48));
  await editor.getByLabel("Ends").fill(istInput(51));
  await section(admin, "Location");
  await editor.getByRole("textbox", { name: "Venue" }).fill("Robotics Lab");
  await editor.getByRole("textbox", { name: "Address or directions" }).fill("Block C, second floor");

  await section(admin, "Photos");
  await editor.getByLabel("Upload file for Cover photo").setInputFiles(await photo("cover.jpg", "#224466"));
  await expect(editor.getByRole("img", { name: "Cover photo preview" })).toBeVisible();
  await editor
    .getByLabel("Upload event photos")
    .setInputFiles([
      await photo("one.jpg", "#884422"),
      await photo("two.jpg", "#228844"),
      await photo("three.jpg", "#442288"),
    ]);
  await expect(editor.getByText("3 photos.")).toBeVisible();
  await editor.getByLabel("Caption").first().fill("Wiring the motor driver");
  await editor.getByRole("button", { name: "Move photo 3 earlier" }).click();
  // Replacing keeps the caption
  const firstImage = editor.getByRole("img", { name: "Wiring the motor driver" });
  const before = await firstImage.getAttribute("src");
  await editor.getByLabel("Replace photo 1").setInputFiles(await photo("better.jpg", "#aa3355"));
  await expect.poll(() => firstImage.getAttribute("src")).not.toBe(before);
  // Bad files explain themselves
  await editor.getByLabel("Upload event photos").setInputFiles({
    name: "notes.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF"),
  });
  await expect(editor.getByText("Only PNG, JPG, WEBP and GIF images can be uploaded.")).toBeVisible();
  await editor.getByRole("button", { name: "Dismiss" }).click();

  await section(admin, "Registration");
  await editor.getByRole("button", { name: "Add a question" }).click();
  // The label must keep focus while typing, and choices may contain commas
  await editor.getByRole("textbox", { name: "Question", exact: false }).first().pressSequentially("Which kit?");
  await editor.getByLabel("Kind of answer").selectOption("select");
  await editor.getByRole("textbox", { name: "Choices" }).fill("Kit A, small\nKit B, large");

  await section(admin, "Extra details");
  await editor.getByRole("button", { name: "Add speakers" }).click();
  await editor.getByRole("button", { name: "Add a speaker" }).click();
  await editor.getByRole("textbox", { name: "Name" }).fill("Test Speaker");
  await editor.getByRole("button", { name: "Add schedule" }).click();
  await editor.getByRole("button", { name: "Add a session" }).click();
  await editor.getByRole("textbox", { name: "Time" }).fill("6:00 pm");
  await editor.getByRole("textbox", { name: "Session", exact: false }).last().fill("Assembly");
  await section(admin, "Search and publishing");
  await expect(editor.getByRole("textbox", { name: "Web address" })).toHaveValue("rover-build-night");

  await editor.getByRole("button", { name: "Save draft" }).click();
  await expect(editor.getByText(/All changes saved/)).toBeVisible();

  const visitor = await openAs(browser, "visitor", "/events");
  await expect(visitor.getByText("Rover Build Night")).toHaveCount(0);

  // The preview shows unsaved work with the public page itself
  await section(admin, "Basics");
  await editor.getByRole("textbox", { name: "Short summary" }).fill("Preview wording for the rover night.");
  await editor.getByRole("button", { name: "Preview" }).click();
  const preview = admin.getByRole("dialog", { name: "Event preview" });
  await expect(preview.getByRole("heading", { level: 1 })).toHaveText("Rover Build Night");
  await expect(preview.getByText("Preview wording for the rover night.")).toBeVisible();
  await preview.getByRole("button", { name: "Back to editing" }).click();

  await editor.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(editor.getByText("On the website")).toBeVisible();
  await expect(visitor.getByRole("link", { name: "Rover Build Night", exact: true })).toBeVisible();

  // Editing a published event keeps every photo
  await editor.getByRole("textbox", { name: "Short summary" }).fill("Build and race a small rover in one evening.");
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(editor.getByText(/All changes saved/)).toBeVisible();
  let stored = await server.db.collection("events").findOne({ slug: "rover-build-night" });
  expect(stored?.gallery).toHaveLength(3);
  expect(stored?.gallery[0].caption).toBe("Wiring the motor driver");
  expect(stored?.custom_fields[0]).toMatchObject({
    label: "Which kit?",
    options: ["Kit A, small", "Kit B, large"],
  });
  await editor.getByRole("button", { name: "Close editor" }).click();

  // Public page and registration
  const student = await openAs(browser, "student", "/events/rover-build-night");
  for (const text of ["Robotics Lab", "Block C, second floor", "Test Speaker", "Assembly", "0 of 60 seats filled"]) {
    await expect(student.getByText(text).first()).toBeVisible();
  }
  await student.getByRole("combobox", { name: /Which kit/ }).selectOption("Kit A, small");
  await student.getByRole("button", { name: "Submit Event Registration" }).click();
  await expect(student.getByTestId("registration-status-banner")).toContainText("Pending");

  await admin.goto("/admin/events");
  await admin.getByRole("link", { name: "1 registration, 1 to review" }).click();
  await admin.getByRole("button", { name: "Approve" }).click();
  await expect
    .poll(async () => (await server.db.collection("event_registrations").findOne({}))?.status)
    .toBe("confirmed");
  await student.reload();
  await expect(student.getByTestId("registration-status-banner")).toContainText("Confirmed");

  // The event ends, and the team writes it up
  await admin.goto("/admin/events");
  await admin.getByRole("button", { name: "Edit Rover Build Night" }).click();
  await section(admin, "Date and time");
  await editor.getByLabel("Starts").fill(istInput(-30));
  await editor.getByLabel("Ends").fill(istInput(-27));
  await section(admin, "After the event");
  await editor.getByRole("textbox", { name: "How it went" }).fill("Six rovers finished the course.");
  await editor.getByRole("textbox", { name: "Highlights" }).fill("First rover done in 40 minutes\nTwo teams swapped parts");
  await editor.getByRole("button", { name: "Add a result" }).click();
  await editor.getByRole("textbox", { name: "Place or award" }).fill("1st place");
  await editor.getByRole("textbox", { name: "Person or team" }).fill("Team Torque");
  await editor.getByRole("button", { name: "Save changes" }).click();
  await expect(editor.getByText(/All changes saved/)).toBeVisible();
  await editor.getByRole("button", { name: "Close editor" }).click();
  await expect(admin.getByRole("button", { name: /^Past 1/ })).toHaveAttribute("aria-pressed", "true");

  await visitor.goto("/events?view=past");
  await expect(visitor.getByText("3 photos")).toBeVisible();
  await visitor.getByRole("link", { name: "Rover Build Night", exact: true }).click();
  await expect(visitor.getByRole("heading", { level: 1 })).toHaveText("Rover Build Night");
  for (const text of [
    "Six rovers finished the course.",
    "First rover done in 40 minutes",
    "Team Torque",
    "Test Speaker",
    "Assembly",
    "Then they race it across the lab.",
  ]) {
    await expect(visitor.getByText(text).first()).toBeVisible();
  }
  await expect(visitor.getByRole("button", { name: "Submit Event Registration" })).toHaveCount(0);

  // Photos open full size and work from the keyboard
  await visitor.getByRole("button", { name: "Open photo: Wiring the motor driver" }).click();
  const viewer = visitor.getByRole("dialog");
  await expect(viewer.getByText("Photo 1 of 3")).toBeVisible();
  await visitor.keyboard.press("ArrowRight");
  await expect(viewer.getByText("Photo 2 of 3")).toBeVisible();
  await visitor.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await visitor.getByRole("link", { name: "Past events" }).click();
  await expect(visitor).toHaveURL(/view=past/);

  // Archive, restore, publish again
  const menu = () => admin.getByRole("button", { name: "More actions for Rover Build Night" });
  await menu().click();
  await admin.getByRole("button", { name: "Archive", exact: true }).click();
  await expect(visitor.getByText("Rover Build Night")).toHaveCount(0);
  await admin.getByRole("button", { name: /^Archived 1/ }).click();
  await menu().click();
  await admin.getByRole("button", { name: "Restore as a draft" }).click();
  await admin.getByRole("button", { name: /^Drafts 1/ }).click();
  stored = await server.db.collection("events").findOne({ slug: "rover-build-night" });
  expect(stored).toMatchObject({ is_archived: false, is_published: false, registered_count: 1 });
  expect(stored?.gallery).toHaveLength(3);
  expect(stored?.recap).toBe("Six rovers finished the course.");
  await menu().click();
  await admin.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(visitor.getByRole("link", { name: "Rover Build Night", exact: true })).toBeVisible();

  // Duplicate, then delete the original
  await admin.getByRole("button", { name: /^Past 1/ }).click();
  await menu().click();
  await admin.getByRole("button", { name: "Duplicate as a new draft" }).click();
  await editor.getByRole("button", { name: "Save draft" }).click();
  await expect(editor.getByText(/All changes saved/)).toBeVisible();
  await editor.getByRole("button", { name: "Close editor" }).click();
  await admin.getByRole("button", { name: /^Past 1/ }).click();
  await menu().click();
  await admin.getByRole("button", { name: "Delete…" }).click();
  const confirm = admin.getByRole("dialog", { name: "Delete Rover Build Night" });
  await expect(confirm.getByText("its 1 registration will be erased")).toBeVisible();
  await expect(confirm.getByRole("button", { name: "Delete permanently" })).toBeDisabled();
  await confirm.getByLabel("Type the event title to confirm").fill("rover build night");
  await confirm.getByRole("button", { name: "Delete permanently" }).click();
  await expect(confirm).toBeHidden();
  expect(await server.db.collection("event_registrations").countDocuments()).toBe(0);
  const left = await server.db.collection("events").find().toArray();
  expect(left.map((e) => e.slug)).toEqual(["rover-build-night-copy"]);
  expect(problems).toEqual([]);
});

test("the editor protects unsaved work", async ({ browser }) => {
  const admin = await openAs(browser, "editor", "/admin/events?new=1", 390);
  const editor = admin.getByRole("dialog", { name: "New event" });
  await editor.getByRole("textbox", { name: "Event title" }).fill("Unsaved idea");
  await admin.route("**/api/admin/resource", (route) => route.abort());
  await editor.getByRole("button", { name: "Save draft" }).click();
  await expect(editor.getByRole("alert").filter({ hasText: "Could not reach the server" })).toBeVisible();
  await expect(editor.getByRole("textbox", { name: "Event title" })).toHaveValue("Unsaved idea");
  await admin.keyboard.press("Escape");
  await editor.getByRole("button", { name: "Keep editing" }).click();
  await admin.keyboard.press("Escape");
  await editor.getByRole("button", { name: "Discard" }).click();
  await expect(editor).toBeHidden();
});

test("reviewers can filter registrations, note applications and read messages", async ({ browser }) => {
  const now = new Date().toISOString();
  const event = async (slug: string) =>
    String(
      (
        await server.cms("admin", {
          resource: "events",
          action: "create",
          payload: sampleEvent(slug),
        })
      ).json.data?.id
    );
  const [first, second] = [await event("filter-a"), await event("filter-b")];
  await server.db.collection("event_registrations").insertMany(
    [first, second].map((event_id, i) => ({
      id: `reg-${i}`,
      event_id,
      full_name: `Person ${i + 1}`,
      email: `p${i}@vishnu.edu.in`,
      roll_number: `R${i}`,
      status: "pending",
      created_at: now,
    }))
  );
  await server.db.collection("membership_applications").insertOne({
    id: "app-1",
    full_name: "Test Applicant",
    email: "a@vishnu.edu.in",
    roll_number: "R9",
    branch: "ECE",
    year_of_study: "2nd Year",
    primary_track: "Robotics",
    motivation: "I like motors.",
    status: "pending",
    created_at: now,
  });
  await server.db.collection("contact_messages").insertOne({
    id: "msg-1",
    name: "Test Sender",
    email: "s@example.com",
    subject: "Lab visit",
    message: "Can we visit?",
    status: "unread",
    created_at: now,
  });

  const page = await openAs(browser, "moderator", `/admin/registrations?event=${first}`);
  await expect(page.getByText("Person 1").first()).toBeVisible();
  await expect(page.getByText("Person 2")).toHaveCount(0);
  const csv = await page.request.get(
    (await page.getByRole("link", { name: /csv|export/i }).getAttribute("href"))!
  );
  expect(await csv.text()).toContain("Person 1");
  expect(await csv.text()).not.toContain("Person 2");
  await page.getByLabel("Show registrations for").selectOption("");
  await expect(page.getByText("Person 2").first()).toBeVisible();

  await page.goto("/admin/applications");
  await page.getByRole("button", { name: "Review" }).click();
  await expect(page.getByText("ECE", { exact: true })).toBeVisible();
  await page.getByLabel("Private notes for reviewers").fill("Met at the open lab.");
  await page.getByRole("button", { name: "Save notes" }).click();
  await expect
    .poll(async () => (await server.db.collection("membership_applications").findOne({}))?.reviewer_notes)
    .toBe("Met at the open lab.");

  await page.goto("/admin/messages");
  await page.getByRole("button", { name: "Read", exact: true }).click();
  await expect(page.getByRole("link", { name: "Reply by email" })).toHaveAttribute(
    "href",
    /^mailto:s@example\.com/
  );
  await expect
    .poll(async () => (await server.db.collection("contact_messages").findOne({}))?.status)
    .toBe("read");
});
