import { expect, test, type Browser } from "playwright/test";
import { startTestServer, type TestRole, type TestServer } from "../helpers/test-server";

let server: TestServer;
const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1140, 1240, 1280, 1440, 1920];
const PAGES = ["/", "/about", "/events", "/projects", "/team", "/gallery", "/contact", "/join", "/activities", "/journal", "/announcements"];

async function openAs(browser: Browser, role: TestRole | "visitor", address: string, width: number, motion = false) {
  const context = await browser.newContext({
    baseURL: server.base,
    viewport: { width, height: 800 },
    reducedMotion: motion ? "no-preference" : "reduce",
  });
  if (role !== "visitor") {
    await context.addCookies([{ name: "bc_member_jwt", value: server.tokens[role], url: server.base }]);
  }
  const page = await context.newPage();
  await page.goto(address);
  return page;
}
const setSections = (keys: string[]) =>
  server.cms("admin", {
    resource: "settings",
    action: "update",
    payload: {
      sections: Object.fromEntries(
        ["events", "projects", "team", "gallery", "journal", "announcements", "activities", "mentors"].map(
          (key) => [key, keys.includes(key)]
        )
      ),
    },
  });

test.beforeAll(async () => {
  server = await startTestServer(3114, "buildclub_navigation_test");
});
test.afterAll(async () => {
  await server?.stop();
});

for (const [label, sections] of [
  ["usual", ["events", "projects", "team", "gallery"]],
  ["all optional", ["events", "projects", "team", "gallery", "journal", "announcements", "activities"]],
] as const) {
  test(`the bar stays aligned with the ${label} sections for every kind of visitor`, async ({ browser }) => {
    test.setTimeout(90_000);
    await setSections([...sections]);
    for (const role of ["visitor", "student", "admin"] as const) {
      const page = await openAs(browser, role, "/about", 1440);
      // Text renders a little wider on other systems; the bar needs room to spare
      await page.addStyleTag({ content: "header a, header button { letter-spacing: 0.35px !important }" });
      if (role !== "visitor") await expect(page.locator("header").getByText("Logout")).toHaveCount(1);
      for (const width of WIDTHS) {
        await page.setViewportSize({ width, height: 800 });
        const bar = await page.evaluate(() => {
          const header = document.querySelector("header")!;
          const row = header.firstElementChild!;
          const items = [...row.querySelectorAll<HTMLElement>("a, button")].filter((el) => el.offsetParent);
          const boxes = items.map((el) => ({ text: (el.textContent || el.ariaLabel || "").trim(), ...el.getBoundingClientRect().toJSON() }));
          boxes.sort((a, b) => a.left - b.left);
          const links = [...row.querySelectorAll<HTMLElement>("nav a")].filter((el) => el.offsetParent).map((el) => el.getBoundingClientRect());
          const main = document.querySelector("main .page-container")!.getBoundingClientRect();
          const inner = row.getBoundingClientRect();
          return {
            height: header.getBoundingClientRect().height,
            edges: [Math.round(inner.left - main.left), Math.round(inner.right - main.right)],
            overlaps: boxes.slice(1).filter((b, i) => b.left < boxes[i].right - 0.5).map((b) => b.text),
            offCentre: boxes.filter((b) => Math.abs((b.top + b.bottom) / 2 - 36) > 1).map((b) => b.text),
            short: boxes.filter((b) => b.height < 40).map((b) => b.text),
            outside: boxes.filter((b) => b.right > innerWidth || b.left < 0).map((b) => b.text),
            gaps: [...new Set(links.slice(1).map((b, i) => Math.round(b.left - links[i].right)))],
            parts: [...row.children].map((el) => Math.round(el.getBoundingClientRect().width)),
            navOffset: links.length ? (links[0].left + links.at(-1)!.right) / 2 - document.documentElement.clientWidth / 2 : 0,
          };
        });
        const where = `${role} ${width}px`;
        expect(bar.height, where).toBe(73);
        expect(bar.edges, `${where}: lines up with the page`).toEqual([0, 0]);
        expect(bar.overlaps, `${where}: overlap`).toEqual([]);
        expect(bar.offCentre, `${where}: vertical centring`).toEqual([]);
        expect(bar.short, `${where}: small targets`).toEqual([]);
        expect(bar.outside, `${where}: cut off`).toEqual([]);
        expect(bar.gaps.length, `${where}: uneven gaps ${bar.gaps}`).toBeLessThanOrEqual(1);
        if (label === "usual" && role === "visitor") expect(Math.abs(bar.navOffset), `${where}: centred, parts ${bar.parts}`).toBeLessThan(2);
      }
      await page.context().close();
    }
  });
}

test("layout changes apply at once with reduced motion, without a frame of the old layout", async ({ browser }) => {
  const page = await openAs(browser, "visitor", "/gallery", 1280);
  // A transition on every property, however short, would still give the old value here
  const padding = await page.evaluate(() => {
    const row = document.querySelector<HTMLElement>("header .page-container")!;
    row.getBoundingClientRect();
    row.style.paddingLeft = "7px";
    return getComputedStyle(row).paddingLeft;
  });
  expect(padding).toBe("7px");
});

test("the bar fits the smallest phones before the web fonts arrive", async ({ browser }) => {
  const context = await browser.newContext({ baseURL: server.base, viewport: { width: 320, height: 800 } });
  await context.route(/\.woff2?($|\?)/, (route) => route.abort());
  const page = await context.newPage();
  for (const address of PAGES) {
    await page.goto(address);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow, address).toBeLessThanOrEqual(0);
  }
});

test("the phone menu works on every public page", async ({ browser }) => {
  test.setTimeout(90_000);
  await setSections(["events", "projects", "team", "gallery", "journal", "announcements", "activities"]);
  const page = await openAs(browser, "admin", "/", 360);
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  for (const address of PAGES) {
    await page.goto(address);
    // The page eases in over a few pixels, so measure once it has settled
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished)));
    const top = await page.evaluate(() => document.querySelector("main")!.getBoundingClientRect().top);
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(menu.getByRole("link", { name: "CMS" }), address).toBeVisible();
    const open = await page.evaluate(() => ({
      top: document.querySelector("main")!.getBoundingClientRect().top,
      locked: getComputedStyle(document.documentElement).overflowY,
      small: [...document.querySelectorAll<HTMLElement>("#mobile-nav a, #mobile-nav button")].filter((el) => el.offsetHeight < 44).length,
      behind: document.elementFromPoint(180, innerHeight - 5)?.closest("main") !== null,
    }));
    expect(open, address).toEqual({ top, locked: "hidden", small: 0, behind: false });
    await page.getByRole("button", { name: "Close navigation menu" }).click();
    await expect(menu).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  }
});

test("the phone menu closes in every expected way", async ({ browser }) => {
  await setSections(["events", "projects", "team", "gallery"]);
  const page = await openAs(browser, "visitor", "/about", 390);
  const button = page.getByRole("button", { name: /navigation menu/ });
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  const open = async () => {
    await button.click();
    await expect(menu).toBeVisible();
  };
  await open();
  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await expect(button).toBeFocused();
  await open();
  await page.getByTestId("menu-backdrop").click({ position: { x: 100, y: 600 } });
  await expect(menu).toHaveCount(0);
  await open();
  for (let i = 0; i < 12 && (await menu.count()); i += 1) await page.keyboard.press("Tab");
  await expect(menu).toHaveCount(0);
  await page.evaluate(() => scrollTo(0, 0));
  await open();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(menu).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  await page.setViewportSize({ width: 390, height: 800 });
  await open();
  await menu.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/\/contact$/);
  await expect(menu).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

test("motion is smooth by default, off for reduced motion, and history still works", async ({ browser }) => {
  const calm = await openAs(browser, "visitor", "/about", 1280);
  expect(await calm.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)).toBe("auto");
  const page = await openAs(browser, "visitor", "/about", 1280, true);
  // The wheel glides: one turn is still moving a moment later, then comes to rest
  await expect(page.locator("html.lenis")).toBeAttached();
  await page.mouse.move(400, 400);
  await page.mouse.wheel(0, 600);
  const glide = await page.evaluate(async () => {
    const seen: number[] = [];
    for (let i = 0; i < 60; i += 1) {
      await new Promise((done) => requestAnimationFrame(done));
      seen.push(Math.round(scrollY));
    }
    return seen;
  });
  expect(new Set(glide).size, `positions ${glide}`).toBeGreaterThan(8);
  expect(glide.every((y, i) => i === 0 || y >= glide[i - 1])).toBe(true);
  await page.evaluate(() => scrollTo({ top: 600, behavior: "instant" }));
  await page.locator("header").getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/contact/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goBack();
  await expect(page).toHaveURL(/about/);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(400);
});
