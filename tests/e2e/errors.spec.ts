import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "playwright/test";
import { sampleEvent, startTestServer, type TestServer } from "../helpers/test-server";

let server: TestServer;

test.beforeAll(async () => {
  server = await startTestServer(3115, "buildclub_errors_test");
  await server.cms("admin", { resource: "events", action: "create", payload: sampleEvent("fragile") });
});
test.afterAll(async () => {
  await server?.stop();
});

async function looksRight(page: Page, name: string) {
  for (const width of [320, 390, 768, 1280, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${name} ${width}`).toBeLessThanOrEqual(0);
  }
  const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(violations.map((v) => `${name}: ${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([]);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.screenshot({ path: `test-results/errors/${name}-${width}.png` });
  }
}

test.use({ contextOptions: { reducedMotion: "reduce" } });

test("missing pages answer 404 with a way back", async ({ page }) => {
  for (const path of ["/nowhere", "/events/nowhere", "/projects/nowhere", "/journal"]) {
    const res = await page.goto(server.base + path);
    expect(res!.status(), path).toBe(404);
    await expect(page.getByRole("heading", { level: 1, name: "This page is not connected." })).toBeVisible();
  }
  await looksRight(page, "missing");
  await page.getByRole("link", { name: "Go to the home page" }).click();
  await expect(page).toHaveURL(server.base + "/");
});

test("a page that crashes explains itself, hides the details and recovers", async ({ page }) => {
  const events = server.db.collection("events");
  const { schedule } = (await events.findOne({ slug: "fragile" }))!;
  await events.updateOne({ slug: "fragile" }, { $set: { schedule: [null] } });
  const res = await page.goto(server.base + "/events/fragile");
  expect(res!.status()).toBe(500);
  await expect(page.getByRole("heading", { level: 1, name: "This page did not load." })).toBeVisible();
  await expect(page.getByText(/^Reference: /)).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/is not a function|TypeError|schedule/);
  await expect(page.getByRole("banner")).toBeVisible();
  await looksRight(page, "crash");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("button", { name: "Try again" })).toBeEnabled();
  await events.updateOne({ slug: "fragile" }, { $set: { schedule } });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("heading", { level: 1, name: /Event fragile|fragile/ })).toBeVisible();
});

test("students are told politely that the CMS is not for them", async ({ page, context }) => {
  await context.addCookies([{ name: "bc_member_jwt", value: server.tokens.student, url: server.base }]);
  const res = await page.goto(server.base + "/admin/dashboard");
  expect(res!.status()).toBe(403);
  await expect(page.getByRole("heading", { level: 1, name: "Admin access required" })).toBeVisible();
  await looksRight(page, "denied");
});

test("a lost connection is announced and forgotten", async ({ page, context }) => {
  await page.goto(server.base + "/about");
  const notice = page.getByText(/^You are offline/);
  await expect(notice).toHaveCount(0);
  await context.setOffline(true);
  await expect(notice).toBeVisible();
  await context.setOffline(false);
  await expect(notice).toHaveCount(0);
});
