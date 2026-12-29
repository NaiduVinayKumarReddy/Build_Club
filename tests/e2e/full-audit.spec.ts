import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "playwright/test";

const SCREENSHOT_DIR = path.resolve(
  process.cwd(),
  "reports/production-readiness/screenshots"
);

const PUBLIC_ROUTES = [
  "/",
  "/about",
  "/events",
  "/team",
  "/gallery",
  "/activities",
  "/projects",
  "/announcements",
  "/join",
  "/contact",
];

const VIEWPORTS = [
  { name: "mobile-320", width: 320, height: 640 },
  { name: "mobile-375", width: 375, height: 812 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "mobile-430", width: 430, height: 932 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "laptop-1366", width: 1366, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe("Full Functional, Responsive, SEO, Auth & Accessibility Audit", () => {
  test("verifies the first view, direct Google OAuth Login link, and domain error banner", async ({
    page,
    request,
  }) => {
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });
    page.on("pageerror", (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/", { waitUntil: "domcontentloaded" });

    await expect(page.locator("h1").first()).toBeVisible();
    await expect(page.locator("h1").first()).toHaveCSS("opacity", "1");

    // Login button in header links directly to /api/auth/google (no /login page)
    const loginLink = page.locator("header a", { hasText: /^Login$/i }).first();
    await expect(loginLink).toBeVisible();
    await expect(loginLink).toHaveAttribute("href", "/api/auth/google");

    // /login standalone page is removed -> 404
    const loginPageRes = await request.get("/login");
    expect(loginPageRes.status()).toBe(404);

    // OAuth error query param shows crisp dismissible alert banner and cleans URL
    await page.goto("/?auth_error=domain_not_allowed");
    const alertBanner = page.locator('header').locator('..').getByRole("alert");
    await expect(alertBanner).toContainText("@vishnu.edu.in");
    expect(page.url()).not.toContain("auth_error");
    await page.getByRole("button", { name: "Dismiss sign-in notice" }).click();
    await expect(alertBanner).toHaveCount(0);

    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test("audits every public route, HTTP 200, immediate H1, broken images, and /admin noindex", async ({
    page,
  }) => {
    const consoleErrors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(msg.text());
    });

    await page.setViewportSize({ width: 1280, height: 800 });

    for (const route of PUBLIC_ROUTES) {
      const res = await page.goto(route, { waitUntil: "networkidle" });
      expect(res?.status(), `HTTP status for ${route}`).toBe(200);

      const h1 = page.locator("h1").first();
      await expect(h1, `H1 visible on ${route}`).toBeVisible();
      await expect(h1, `H1 opacity 1 on ${route}`).toHaveCSS("opacity", "1");

      // Confirm visible images loaded properly
      const brokenImgs = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll("img"));
        return imgs
          .filter((img) => {
            const style = window.getComputedStyle(img);
            return (
              style.display !== "none" &&
              img.complete &&
              img.naturalWidth === 0
            );
          })
          .map((img) => img.getAttribute("src"));
      });
      expect(brokenImgs, `Broken images on ${route}`).toEqual([]);
    }

    // Verify 0 console errors across all public pages before intentional 404 probe
    expect(consoleErrors).toEqual([]);

    // 404 route works cleanly
    const notFound = await page.goto("/non-existent-buildclub-page");
    expect(notFound?.status()).toBe(404);

    // Admin login has robots noindex
    await page.goto("/admin/login");
    const robotsMeta = page.locator('meta[name="robots"]');
    await expect(robotsMeta).toHaveAttribute("content", /noindex/i);
  });

  test("checks all 8 viewports (320px to 1440px) for overflow, with and without a saved dark preference from the old site, & key screenshots", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const consoleErrors: string[] = [];

    for (const theme of ["light", "dark"] as const) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await ctx.addInitScript((t) => {
        localStorage.setItem("buildclub-theme", t);
      }, theme);
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });

      for (const vp of VIEWPORTS) {
        await page.setViewportSize({ width: vp.width, height: vp.height });
        await page.goto("/", { waitUntil: "domcontentloaded" });
        await page.waitForTimeout(350);

        const overflow = await page.evaluate(() => {
          return document.documentElement.scrollWidth - document.documentElement.clientWidth;
        });
        expect(
          overflow,
          `Horizontal overflow on / at ${vp.name} (${theme})`
        ).toBeLessThanOrEqual(1);

        if (vp.width === 1440 || vp.width === 390 || vp.width === 320) {
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `home-${vp.name}-${theme}.png`),
          });
        }
      }

      if (theme === "dark") {
        await page.setViewportSize({ width: 1440, height: 900 });
        for (const sub of ["/about", "/gallery", "/join", "/contact"]) {
          await page.goto(sub, { waitUntil: "networkidle" });
          await page.screenshot({
            path: path.join(SCREENSHOT_DIR, `sub-${sub.replace("/", "")}-1440-dark.png`),
          });
        }
      }

      await ctx.close();
    }

    expect(consoleErrors).toEqual([]);
  });

  test("tests client-side form validation, Home/End keyboard navigation, mobile drawer, and reduced motion", async ({
    page,
    request,
  }) => {
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/");
    await page.waitForTimeout(150);

    // Keyboard End/Home scroll on desktop
    await page.keyboard.press("End");
    await page.waitForTimeout(150);
    const scrolledDownY = await page.evaluate(() => window.scrollY);
    expect(scrolledDownY).toBeGreaterThan(200);

    await page.keyboard.press("Home");
    await page.waitForTimeout(150);
    const returnedTopY = await page.evaluate(() => window.scrollY);
    expect(returnedTopY).toBeLessThanOrEqual(5);

    // Contact and Join forms enforce @vishnu.edu.in Google sign-in gate before allowing submissions
    let contactPosts = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/contact") && req.method() === "POST") contactPosts++;
    });
    await page.goto("/contact");
    const contactGate = page.getByTestId("login-required-gate");
    await expect(contactGate).toBeVisible();
    await expect(contactGate.locator("a")).toHaveAttribute(
      "href",
      "/api/auth/google?next=%2Fcontact"
    );
    expect(contactPosts).toBe(0);

    let joinPosts = 0;
    page.on("request", (req) => {
      if (req.url().includes("/api/memberships") && req.method() === "POST") joinPosts++;
    });
    await page.goto("/join");
    // Signed-out visitors can fill the form; sending it asks for sign-in and keeps the answers
    const joinForm = page.locator("main form");
    await joinForm.getByRole("button", { name: "Submit Application" }).click();
    await expect(joinForm.getByRole("alert").first()).toBeVisible();
    await expect(page.locator("#join-name")).toBeFocused();
    await page.locator("#join-name").fill("QA Applicant");
    await page.locator("#join-roll").fill("23PA1A0501");
    await page.locator("#join-email").fill("23pa1a0501@gmail.com");
    await page.locator("#join-branch").selectOption("ECE");
    await page.locator("#join-year").selectOption("2nd Year");
    await page.locator("#join-track").selectOption({ label: "Robotics & Hardware" });
    await page.locator("#join-tools").fill("Arduino");
    await page.locator("#join-idea").fill("A line-following rover for the campus open day.");
    await joinForm.getByRole("button", { name: "Submit Application" }).click();
    await expect(joinForm.getByRole("alert")).toContainText("@vishnu.edu.in");
    await page.locator("#join-email").fill("23pa1a0501@vishnu.edu.in");
    await joinForm.getByRole("button", { name: "Submit Application" }).click();
    const joinGate = page.getByTestId("login-required-gate");
    await expect(joinGate.locator("a")).toHaveAttribute(
      "href",
      "/api/auth/google?next=%2Fjoin"
    );
    await page.getByRole("button", { name: "Back to the form" }).click();
    await expect(page.locator("#join-name")).toHaveValue("QA Applicant");
    expect(joinPosts).toBe(0);

    // /profile redirects unauthenticated visitors to Google login with return target
    const profileRes = await request.get("/profile", { maxRedirects: 0 });
    expect([307, 308]).toContain(profileRes.status());
    expect(profileRes.headers()["location"]).toContain("/api/auth/google?next=%2Fprofile");

    // Mobile drawer opens, shows Login direct Google OAuth link, and closes on Escape
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    const drawer = page.getByRole("navigation", { name: "Mobile navigation" });
    await expect(drawer).toBeVisible();
    await expect(drawer.locator("a", { hasText: /^Login$/i })).toHaveAttribute(
      "href",
      "/api/auth/google"
    );
    await page.keyboard.press("Escape");
    await expect(drawer).toHaveCount(0);

    // Reduced-motion media preference
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    await expect(page.locator("h1").first()).toBeVisible();
  });

  test("runs automated axe-core WCAG 2.2 AA accessibility audit across key routes", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const routesToScan = ["/", "/about", "/events", "/gallery", "/join", "/contact"];
    const allViolations: Array<{
      route: string;
      theme: string;
      id: string;
      impact: string | null | undefined;
      nodes: number;
      help: string;
    }> = [];

    for (const theme of ["light", "dark"] as const) {
      const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
      await ctx.addInitScript((t) => {
        localStorage.setItem("buildclub-theme", t);
      }, theme);
      const page = await ctx.newPage();

      for (const route of routesToScan) {
        await page.goto(route, { waitUntil: "networkidle" });
        const results = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
          .analyze();

        for (const v of results.violations) {
          allViolations.push({
            route,
            theme,
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.length,
            help: v.help,
          });
        }
      }

      await ctx.close();
    }

    fs.writeFileSync(
      path.join(process.cwd(), "reports/production-readiness/axe-violations.json"),
      JSON.stringify(allViolations, null, 2)
    );

    const criticalOrSerious = allViolations.filter(
      (v) => v.impact === "critical" || v.impact === "serious"
    );
    expect(
      criticalOrSerious,
      `Critical/serious WCAG violations found: ${JSON.stringify(criticalOrSerious, null, 2)}`
    ).toEqual([]);
  });
});
