import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser } from "playwright/test";
import {
  sampleEvent,
  sampleJournal,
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
  await page.goto(path);
  return page;
}

test.beforeAll(async () => {
  server = await startTestServer(3108, "buildclub_layout_test");
  const sections = Object.fromEntries(
    ["events", "projects", "team", "gallery", "journal", "announcements", "activities", "mentors"].map(
      (key) => [key, true]
    )
  );
  await server.cms("admin", { resource: "settings", action: "update", payload: { sections } });
  await server.cms("admin", { resource: "events", action: "create", payload: sampleEvent("bench") });
  await server.cms("admin", {
    resource: "journal",
    action: "create",
    payload: sampleJournal("motor-driver"),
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

const PATHS: Array<[TestRole | "visitor", string]> = [
  ["visitor", "/"],
  ["visitor", "/journal"],
  ["visitor", "/journal/motor-driver"],
  ["visitor", "/events/bench"],
  ["visitor", "/team"],
  ["visitor", "/gallery"],
  ["visitor", "/activities"],
  ["student", "/join"],
  ["student", "/contact"],
  ["student", "/profile"],
  ["admin", "/admin/dashboard"],
  ["admin", "/admin/team"],
  ["admin", "/admin/journal"],
  ["super_admin", "/admin/settings"],
];

for (const [role, path] of PATHS) {
  test(`${path} fits every width, passes axe and logs no errors`, async ({ browser }) => {
    const page = await openAs(browser, role, path);
    const problems: string[] = [];
    page.on("pageerror", (err) => problems.push(err.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") problems.push(msg.text());
    });
    await page.reload();

    for (const width of [320, 390, 768, 1024, 1280, 1366, 1440, 1920]) {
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
