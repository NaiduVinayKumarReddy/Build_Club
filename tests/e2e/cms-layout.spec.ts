import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser } from "playwright/test";
import {
  sampleEvent,
  sampleAnnouncement,
  sampleProject,
  sampleTeamMember,
  startTestServer,
  type TestRole,
  type TestServer,
} from "../helpers/test-server";

let server: TestServer;

const image = (n: number) => ({
  id: `p${n}`,
  url: "/images/campus-studio.webp",
  caption: `Photo caption ${n}`,
  alt: "Students at a bench",
});

/** Every optional part filled in, with long words that could break a narrow screen. */
const PAST_EVENT = sampleEvent("showcase", {
  title: "Electromechanical prototyping showcase and demonstration evening",
  starts_at: "2026-02-10T04:30:00.000Z",
  ends_at: "2026-02-10T12:30:00.000Z",
  event_date_label: "Tue, 10 Feb 2026, 10:00 am to 6:00 pm",
  venue_address: "Block C, second floor",
  gallery: [1, 2, 3, 4, 5].map(image),
  speakers: [
    { name: "Test Speaker", role: "Engineer", bio: "Builds robots.", photo_url: "", link_url: "https://example.com" },
  ],
  organizers: [{ name: "Test Organiser", role: "Lead" }],
  partners: [{ name: "Test Partner", kind: "Sponsor", link_url: "" }],
  resources: [{ label: "Slides", url: "https://example.com/slides", note: "PDF" }],
  schedule: [{ time: "10:00 am", title: "Opening", detail: "Welcome" }],
  certificates: "Handed out at the end.",
  recap: "It went well.\n\nEverybody finished a build.",
  highlights: ["Forty prototypes on the tables"],
  outcomes: "Two projects continue in the lab.",
  results: [{ position: "1st place", name: "Team Torque", detail: "A line follower" }],
});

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
  await page.goto(path);
  return page;
}

// Each worker gets its own server and database, so these checks can run side by side
test.describe.configure({ mode: "parallel" });

test.beforeAll(async () => {
  const worker = test.info().parallelIndex;
  server = await startTestServer(3120 + worker, `buildclub_layout_${worker}_test`);
  const sections = Object.fromEntries(
    ["events", "projects", "team", "gallery", "announcements", "activities", "mentors"].map(
      (key) => [key, true]
    )
  );
  await server.cms("admin", { resource: "settings", action: "update", payload: { sections } });
  await server.cms("admin", { resource: "events", action: "create", payload: sampleEvent("bench") });
  await server.cms("admin", { resource: "events", action: "create", payload: PAST_EVENT });
  await server.cms("admin", {
    resource: "events",
    action: "create",
    payload: { title: "Unfinished draft", slug: "unfinished-draft", is_published: false },
  });
  await server.cms("admin", { resource: "projects", action: "create", payload: sampleProject("motor-driver") });
  await server.cms("admin", { resource: "announcements", action: "create", payload: sampleAnnouncement("lab-hours") });
  await server.cms("admin", {
    resource: "team",
    action: "create",
    payload: sampleTeamMember("Asha Rao"),
  });
});

test.afterAll(async () => {
  await server?.stop();
});

const PATHS: Array<[TestRole | "visitor", string]> = [
  ["visitor", "/"],
  ["visitor", "/about"],
  ["visitor", "/projects"],
  ["visitor", "/announcements"],
  ["visitor", "/events"],
  ["visitor", "/events?view=past"],
  ["visitor", "/events/showcase"],
  ["student", "/events/bench"],
  ["visitor", "/projects/motor-driver"],
  ["visitor", "/events/bench"],
  ["visitor", "/team"],
  ["visitor", "/gallery"],
  ["visitor", "/activities"],
  ["student", "/join"],
  ["student", "/contact"],
  ["student", "/profile"],
  ["admin", "/admin/dashboard"],
  ["admin", "/admin/events"],
  ["admin", "/admin/media"],
  ["admin", "/admin/gallery"],
  ["admin", "/admin/registrations"],
  ["admin", "/admin/applications"],
  ["admin", "/admin/messages"],
  ["admin", "/admin/projects"],
  ["admin", "/admin/announcements"],
  ["admin", "/admin/members"],
  ["admin", "/admin/team"],
  ["super_admin", "/admin/settings"],
];

for (const [role, path] of PATHS) {
  test(`${path} as ${role} fits every width, passes axe and logs no errors`, async ({ browser }) => {
    const page = await openAs(browser, role, path);
    const problems: string[] = [];
    page.on("pageerror", (err) => problems.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(msg.text());
    });
    await page.reload();

    for (const width of [320, 375, 430, 600, 768, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth
      );
      expect(overflow, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(0);
    }

    const { violations } = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([]);
    expect(problems).toEqual([]);
  });
}

for (const width of [320, 768, 1280]) {
  test(`every event editor section fits ${width}px and passes axe`, async ({ browser }) => {
    test.setTimeout(90_000);
    const page = await openAs(browser, "admin", "/admin/events", width);
    await page.getByRole("button", { name: /^Past 1/ }).click();
    await page.getByRole("button", { name: /^Edit Electromechanical/ }).click();
    const editor = page.getByRole("dialog", { name: "Edit event" });
    const check = async (name: string) => {
      const wide = await editor.evaluate((root) =>
        [root, ...root.querySelectorAll("*")]
          .filter((el) => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 1)
          .filter((el) => ["auto", "scroll"].includes(getComputedStyle(el).overflowX))
          .map((el) => el.outerHTML.slice(0, 120))
      );
      expect(wide, `${name} scrolls sideways`).toEqual([]);
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(
        violations.map((v) => `${name}: ${v.id}: ${v.nodes[0].html.slice(0, 160)}`)
      ).toEqual([]);
    };
    const names = [
      "Basics",
      "Date and time",
      "Location",
      "Photos",
      "Registration",
      "Extra details",
      "After the event",
      "Search and publishing",
    ];
    for (const [index, name] of names.entries()) {
      if (width < 768) await editor.getByLabel("Go to section").selectOption({ index });
      else
        await editor
          .getByRole("navigation", { name: "Event sections" })
          .getByRole("button", { name })
          .click();
      await expect(editor.getByRole("heading", { level: 3, name })).toBeVisible();
      await check(name);
    }
    await editor.getByRole("button", { name: "Preview" }).click();
    await expect(page.getByRole("dialog", { name: "Event preview" }).getByRole("heading", { level: 1 })).toBeVisible();
    await check("Preview");
  });
}

test("the admin menu on a phone opens, closes with Escape and returns focus", async ({ browser }) => {
  const page = await openAs(browser, "admin", "/admin/dashboard", 375);
  const button = page.getByRole("button", { name: /menu|navigation/i }).first();
  await button.click();
  await expect(page.getByRole("dialog", { name: "Admin navigation" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Admin navigation" })).toBeHidden();
  await expect(button).toBeFocused();
});
