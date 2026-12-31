import { expect, test, type Browser } from "playwright/test";
import { startTestServer, type TestRole, type TestServer } from "../helpers/test-server";

let server: TestServer;
const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1140, 1240, 1280, 1440, 1920];
const PAGES = ["/", "/about", "/events", "/projects", "/team", "/gallery", "/contact", "/join", "/activities", "/announcements"];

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
        ["events", "projects", "team", "gallery", "announcements", "activities", "mentors"].map(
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
  ["all optional", ["events", "projects", "team", "gallery", "announcements", "activities"]],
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
  await setSections(["events", "projects", "team", "gallery", "announcements", "activities"]);
  const page = await openAs(browser, "admin", "/", 360);
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  for (const address of PAGES) {
    await page.goto(address);
    // The page eases in over a few pixels, so measure once it has settled
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished)));
    const top = await page.evaluate(() => document.querySelector("main")!.getBoundingClientRect().top);
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(menu.getByRole("link", { name: "CMS" }), address).toBeVisible();
    const measure = () => page.evaluate(() => ({
      top: document.querySelector("main")!.getBoundingClientRect().top,
      locked: getComputedStyle(document.documentElement).overflowY,
      small: [...document.querySelectorAll<HTMLElement>("#mobile-nav a, #mobile-nav button")].filter((el) => el.offsetHeight < 44).length,
      covers: document.elementFromPoint(180, innerHeight - 2)?.closest("#mobile-nav") !== null,
    }));
    // The sheet unrolls first
    await expect.poll(measure, address).toEqual({ top, locked: "hidden", small: 0, covers: true });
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

test("the phone menu reaches the bottom of every small screen", async ({ browser }) => {
  await setSections(["events", "projects", "team", "gallery"]);
  const page = await openAs(browser, "admin", "/", 390);
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  for (const [width, height] of [[320, 568], [390, 844], [430, 932], [768, 1024], [1086, 1216], [844, 390]]) {
    await page.setViewportSize({ width, height });
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(menu).toBeVisible();
    // The menu slides in over a few pixels, so measure once it has settled
    const box = () => menu.evaluate((el) => ({ bottom: Math.round(el.getBoundingClientRect().bottom), wide: el.scrollWidth - el.clientWidth }));
    await expect.poll(box, { message: `${width}x${height}` }).toEqual({ bottom: height, wide: 0 });
    // On a short screen the last entry is still reachable
    await menu.getByRole("button", { name: "Logout" }).scrollIntoViewIfNeeded();
    await expect(menu.getByRole("button", { name: "Logout" })).toBeInViewport({ ratio: 1 });
    await page.keyboard.press("Escape");
    await expect(menu).toHaveCount(0);
  }
  // Laptops with every section keep a panel, which closes when the page beside it is clicked
  await setSections(["events", "projects", "team", "gallery", "announcements", "activities"]);
  await page.setViewportSize({ width: 1280, height: 1000 });
  await page.goto("/about");
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.getByTestId("menu-backdrop").click({ position: { x: 100, y: 900 } });
  await expect(menu).toHaveCount(0);
});

test("files, pages seen before and pages about to open come from the browser", async ({ browser, request }) => {
  await setSections(["events", "projects", "team", "gallery"]);
  for (const file of ["/brand/emblem.webp", "/images/campus-studio.webp", "/favicon.svg"]) {
    expect((await request.get(server.base + file)).headers()["cache-control"], file).toContain("max-age=86400");
  }
  const page = await openAs(browser, "student", "/", 1280);
  const loads: string[] = [];
  page.on("request", (req) => {
    const to = new URL(req.url());
    const partial = req.headers()["next-router-prefetch"] === "1" || Boolean(req.headers()["next-router-segment-prefetch"]);
    if (req.headers()["rsc"] && !partial) loads.push(to.pathname);
  });
  const link = (name: string) => page.locator("header").getByRole("link", { name, exact: true });
  const visit = async (name: string, address: RegExp) => {
    await link(name).click();
    await expect(page).toHaveURL(address);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  };
  await visit("Team", /team$/);
  await visit("Contact", /contact$/);
  const before = loads.length;
  await visit("Team", /team$/);
  await visit("Contact", /contact$/);
  expect(loads.slice(before), "pages seen a moment ago are not fetched again").toEqual([]);

  // A change in the CMS reaches the pages the browser had kept
  await link("Events").click();
  await expect(page).toHaveURL(/events$/);
  await link("Contact").click();
  const { sampleEvent } = await import("../helpers/test-server");
  const created = await server.cms("admin", { resource: "events", action: "create", payload: sampleEvent("cache-check", { title: "Cache check night", is_published: true }) });
  expect(created.status, JSON.stringify(created.json)).toBeLessThan(300);
  await page.waitForTimeout(5_000);
  await link("Events").click();
  await expect(page.getByText("Cache check night").first()).toBeVisible();
});

test("the opening screen shows once, lifts by itself and stays out of the way", async ({ browser }) => {
  const page = await openAs(browser, "visitor", "/about", 390, true);
  const screen = page.locator(".opening-screen");
  await expect(screen).toBeHidden({ timeout: 4_000 });
  expect(await page.evaluate(() => sessionStorage.getItem("bc-opened"))).toBe("1");
  await page.reload({ waitUntil: "commit" });
  expect(await page.evaluate(() => document.documentElement.dataset.opening ?? "none")).toBe("none");

  const seen = async (address: string, options: object = {}) => {
    const context = await browser.newContext({ baseURL: server.base, ...options });
    const fresh = await context.newPage();
    await fresh.goto(address, { waitUntil: "commit" });
    await fresh.waitForFunction(() => document.querySelector("main"));
    const shown = await fresh.locator(".opening-screen").isVisible();
    await context.close();
    return shown;
  };
  expect(await seen("/about")).toBe(true);
  expect(await seen("/about", { reducedMotion: "reduce" })).toBe(false);

  // Even when a photo never arrives, nobody waits longer than a few seconds
  const stuck = await browser.newContext({ baseURL: server.base });
  await stuck.route(/_next\/image/, () => {});
  const slow = await stuck.newPage();
  await slow.goto("/", { waitUntil: "commit" });
  await expect(slow.locator(".opening-screen")).toBeVisible();
  await expect(slow.locator(".opening-screen")).toBeHidden({ timeout: 4_500 });
  await stuck.close();
});

test("a slow page announces that it is loading", async ({ browser }) => {
  await setSections(["events", "projects", "team", "gallery"]);
  const page = await openAs(browser, "visitor", "/about", 390, true);
  await expect(page.locator(".opening-screen")).toBeHidden({ timeout: 4_000 });
  await page.route(/\/contact\?_rsc/, async (route) => {
    await new Promise((done) => setTimeout(done, 1_500));
    await route.continue();
  });
  await page.getByRole("button", { name: "Open navigation menu" }).click();
  await page.locator("#mobile-nav").getByRole("link", { name: "Contact" }).click();
  const loader = page.getByRole("status", { name: "Loading page" });
  await expect(loader).toBeVisible();
  await expect(page).toHaveURL(/contact$/);
  await expect(loader).toBeHidden();
});

test("the animated menu survives fast taps, turning the device and changing pages", async ({ browser }) => {
  await setSections(["events", "projects", "team", "gallery"]);
  const page = await openAs(browser, "student", "/about", 390, true);
  const problems: string[] = [];
  page.on("pageerror", (err) => problems.push(err.message));
  await expect(page.locator(".opening-screen")).toBeHidden({ timeout: 4_000 });
  const button = page.getByRole("button", { name: /navigation menu/ });
  const menu = page.locator("#mobile-nav");
  // Opening and closing again before either animation has finished
  for (let i = 0; i < 7; i += 1) await button.click();
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(menu).toBeVisible();
  await expect.poll(() => menu.evaluate((el) => Math.round(el.getBoundingClientRect().bottom))).toBe(800);
  await button.click();
  await expect(menu).toHaveCount(0);
  // Turning a tablet hides the menu; turning it back must not show it again
  await button.click();
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(menu).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(menu).toHaveCount(0);
  // The page being left never shows again between the tap and the next page
  await button.click();
  await menu.getByRole("link", { name: "Contact" }).click();
  await expect(page).toHaveURL(/contact$/);
  await expect(menu).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  // The link of the page one is already on just closes the menu
  await button.click();
  await menu.getByRole("link", { name: "Contact" }).click();
  await expect(menu).toHaveCount(0);
  expect(problems).toEqual([]);
});

test("the drawing on the home page turns into the machine by mouse, touch and keyboard", async ({ browser }) => {
  await setSections(["events", "projects", "team", "gallery"]);
  for (const width of [390, 1440]) {
    const page = await openAs(browser, "visitor", "/", width, true);
    await expect(page.locator(".opening-screen")).toBeHidden({ timeout: 4_000 });
    const slider = page.getByRole("slider", { name: "Turn the drawing into the machine" });
    const cut = () => page.locator(".build-stage").evaluate((el) => {
      const box = el.getBoundingClientRect();
      const line = el.querySelector(".build-cut")!.getBoundingClientRect();
      return Math.round(((line.left + line.width / 2 - box.left) / box.width) * 100);
    });
    await expect.poll(cut).toBe(50);
    const box = (await slider.boundingBox())!;
    await slider.click({ position: { x: box.width * 0.2, y: box.height / 2 } });
    await expect.poll(async () => Math.abs((await cut()) - 20)).toBeLessThanOrEqual(3);
    await slider.press("Home");
    expect(await cut()).toBe(0);
    await expect(slider).toHaveAttribute("aria-valuetext", "0% drawing, 100% machine");
    await slider.press("End");
    expect(await cut()).toBe(100);
    if (width === 1440) {
      // The way in is on the first screen
      const button = page.locator("main").getByRole("link", { name: "Become a Member" });
      expect((await button.boundingBox())!.y).toBeLessThan(800);
    }
    await page.context().close();
  }
});

test("a photo that no longer exists is replaced by a drawing", async ({ browser }) => {
  await setSections(["gallery"]);
  await server.db.collection("gallery_items").insertOne({
    id: "gone", title: "Lost photo", caption: "", category: "Workshops", media_type: "image",
    media_url: "https://photos.example.invalid/gone.jpg", thumbnail_url: null, captured_label: "",
    aspect_ratio: "landscape", featured: false, is_published: true, created_at: new Date().toISOString(),
  });
  const page = await openAs(browser, "visitor", "/gallery", 1280);
  const tile = page.getByRole("button", { name: /Lost photo/ });
  await expect(tile.locator("img")).toHaveAttribute("src", /blueprint/);
  await server.db.collection("gallery_items").deleteOne({ id: "gone" });
});
