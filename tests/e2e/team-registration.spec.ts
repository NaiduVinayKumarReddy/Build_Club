import jsQR from "jsqr";
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { Binary } from "mongodb";
import sharp from "sharp";
import { expect, test, type Browser, type Page } from "playwright/test";
import { startTestServer, type TestRole, type TestServer } from "../helpers/test-server";

const WIDTHS = [320, 360, 375, 390, 430, 768, 1024, 1280, 1440];
const SHOTS = path.resolve("test-results/nexora");
let server: TestServer;
let eventId = "";

async function openAs(browser: Browser, role: TestRole | "visitor", address: string, width = 1280) {
  const context = await browser.newContext({
    baseURL: server.base,
    viewport: { width, height: 900 },
    reducedMotion: "reduce",
    acceptDownloads: true,
  });
  if (role !== "visitor") {
    await context.addCookies([{ name: "bc_member_jwt", value: server.tokens[role], url: server.base }]);
  }
  const page = await context.newPage();
  await page.goto(address);
  return page;
}

/** No sideways scrolling, no clipped controls and no WCAG problems at every width. */
async function checkScreens(page: Page, name: string) {
  const before = page.viewportSize()!;
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    const report = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      wide: [...document.querySelectorAll<HTMLElement>("body *")]
        .filter((el) => el.getBoundingClientRect().right > document.documentElement.clientWidth + 0.5)
        .map((el) => el.outerHTML.slice(0, 140)),
      small: [...document.querySelectorAll<HTMLElement>("main button, main input, main select")]
        .filter((el) => el.offsetParent && el.offsetHeight > 1 && !el.matches("[type=checkbox],[type=radio]"))
        .filter((el) => el.offsetHeight < 44)
        .map((el) => el.outerHTML.slice(0, 100)),
    }));
    expect(report.overflow, `${name} scrolls sideways at ${width}px: ${report.wide.join("\n")}`).toBeLessThanOrEqual(0);
    expect(report.small, `${name} has small controls at ${width}px`).toEqual([]);
    if ([320, 768, 1280].includes(width)) {
      const { violations } = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(violations.map((v) => `${name} ${width}: ${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([]);
    }
    if ([320, 390, 768, 1280].includes(width)) {
      await page.screenshot({ path: path.join(SHOTS, `${name}-${width}.png`), fullPage: true });
    }
  }
  await page.setViewportSize(before);
}

const picture = (text: string, width = 600, height = 600) =>
  sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#fff"/><rect x="40" y="40" width="${width - 80}" height="${height - 80}" fill="none" stroke="#000" stroke-width="16"/><text x="50%" y="50%" font-size="40" text-anchor="middle">${text}</text></svg>`
    )
  )
    .png()
    .toBuffer();

const next = (page: Page) => page.getByRole("button", { name: /^Continue to/ }).click();
const heading = (page: Page, name: string) => page.getByRole("heading", { level: 2, name, exact: true });

async function fillMember(page: Page, index: number) {
  const group = page.getByRole("group", { name: new RegExp(`Team member 0${index + 1}`, "i") });
  await group.getByLabel("Full name").fill(`Student Number ${index + 1}`);
  await group.getByLabel("Mobile number").fill(`+91 98480 1230${index}`);
  await group.getByLabel("Roll number").fill(`26pa5a120${index}`);
  await group.getByLabel("Year of study").selectOption("2nd Year");
  await group.getByLabel("Branch").selectOption("AI-DS");
}

/** Stands in for Razorpay's window, with the same callbacks and a genuine signature. */
async function fakeCheckout(page: Page) {
  await page.exposeFunction("payTestOrder", (id: string) => server.razorpay.pay(id));
  await page.route("https://checkout.razorpay.com/**", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: `window.Razorpay = class {
        constructor(options) { this.options = options; window.checkoutOptions = JSON.parse(JSON.stringify(options)); }
        on(event, run) { this.failed = run; }
        open() {
          const box = document.createElement("div");
          box.style.cssText = "position:fixed;inset:0;z-index:9999;background:#fff";
          const add = (name, run) => { const b = document.createElement("button"); b.textContent = name; b.onclick = run; box.append(b); };
          add("Test: pay", async () => { const proof = await window.payTestOrder(this.options.order_id); box.remove(); this.options.handler(proof); });
          add("Test: fail", () => this.failed({ error: { description: "Your bank declined the payment." } }));
          add("Test: close", () => { box.remove(); this.options.modal.ondismiss(); });
          document.body.append(box);
        }
      };`,
    })
  );
}

test.beforeAll(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  server = await startTestServer(3113, "buildclub_team_e2e_test");
  const { createNexoraDraft } = await import("../../scripts/create-nexora-draft.mjs");
  await createNexoraDraft(server.db);
  eventId = (await server.db.collection("events").findOne({ slug: "nexora" }))!.id;
});
test.afterAll(async () => {
  await server?.stop();
});

test("the announced event looks right before registration opens", async ({ browser }) => {
  const { NEXORA_ANNOUNCEMENT, nexoraDraft } = await import("../../scripts/create-nexora-draft.mjs");
  await server.db.collection("events").insertOne({ ...nexoraDraft(), ...NEXORA_ANNOUNCEMENT, slug: "nexora-announced" });
  const page = await openAs(browser, "visitor", "/events/nexora-announced", 390);
  await expect(page.getByText("The club will announce when you can register.")).toBeVisible();
  await checkScreens(page, "announced");
  await server.db.collection("events").deleteOne({ slug: "nexora-announced" });
});

test("NEXORA from draft to verified team", async ({ browser }) => {
  test.setTimeout(240_000);

  // ---- An administrator completes and publishes the draft
  const admin = await openAs(browser, "admin", "/admin/events");
  await admin.getByRole("button", { name: /^Drafts 1/ }).click();
  await admin.getByRole("button", { name: /^Edit NEXORA/ }).click();
  const editor = admin.getByRole("dialog", { name: "Edit event" });
  const go = (name: string) =>
    editor.getByRole("navigation", { name: "Event sections" }).getByRole("button", { name }).click();
  await editor.getByLabel(/^Short summary|^Summary/).fill("Test summary for the automated check.");
  await editor.getByLabel(/^Description|^Full description|^About/).fill("Test description used by the automated check only.");
  await go("Date and time");
  await editor.getByLabel(/^Starts/).fill("2030-02-10T09:00");
  await go("Location");
  await editor.getByLabel(/^Venue/).first().fill("Test Hall");
  await go("Photos");
  await editor.getByRole("button", { name: "Campus studio" }).click();
  await go("Registration");
  await editor.getByLabel("Registration status").selectOption("open");
  await editor.getByLabel("Who can join").fill("Test students");
  await expect(editor.getByLabel("Smallest team")).toHaveValue("4");
  await expect(editor.getByLabel("Largest team")).toHaveValue("5");
  await editor.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(editor.getByText("Enter the registration fee.")).toBeVisible();
  await editor.getByLabel(/Fee per team/).fill("250");
  await expect(editor.getByTestId("payment-mode")).toContainText("test mode");
  await expect(editor.getByRole("checkbox", { name: "Mobile number" })).toBeChecked();
  await editor.getByLabel(/^WhatsApp group link/).fill("https://example.com/group");
  await editor.getByRole("button", { name: "Publish", exact: true }).click();
  await expect(editor.getByText(/Paste the group's invite link/)).toBeVisible();
  await editor.getByLabel(/^WhatsApp group link/).fill("https://chat.whatsapp.com/TestInviteCode123");
  await editor.screenshot({ path: path.join(SHOTS, "cms-settings-1280.png") });
  await editor.getByRole("button", { name: "Publish", exact: true }).click();
  await expect.poll(async () => (await server.db.collection("events").findOne({ id: eventId }))?.is_published).toBe(true);

  // ---- The public page shows the configured facts and leads to the form
  const visitor = await openAs(browser, "visitor", "/events/nexora", 390);
  await expect(visitor.getByText("Minimum: 4 members | Maximum: 5 members")).toBeVisible();
  await expect(visitor.getByText("₹250 per team")).toBeVisible();
  await checkScreens(visitor, "event");
  await visitor.getByRole("link", { name: "Register your team" }).first().click();
  await expect(visitor.getByTestId("login-required-gate")).toBeVisible();
  await expect(visitor.getByRole("link", { name: /Login with/ })).toHaveAttribute("href", /next=%2Fevents%2Fnexora%2Fregister/);

  // ---- Step 1
  const page = await openAs(browser, "student", "/events/nexora/register");
  const problems: string[] = [];
  page.on("pageerror", (err) => problems.push(err.message));
  await fakeCheckout(page);
  await expect(heading(page, "Team details")).toBeVisible();
  await next(page);
  await expect(page.getByText("Enter a team name with at least 2 characters.")).toBeVisible();
  await expect(page.getByLabel("Team name")).toBeFocused();
  await expect(page.getByRole("radio")).toHaveCount(2);
  await expect(page.getByRole("radio", { name: "4 members" })).toBeChecked();
  await checkScreens(page, "step1");
  await page.getByLabel("Team name").fill("Torque Titans");
  await next(page);

  // ---- Step 2: validation, five members, and nothing lost when the size changes
  await expect(heading(page, "Team members")).toBeFocused();
  await expect(page.getByRole("group", { name: /Team member/i })).toHaveCount(4);
  await next(page);
  await expect(page.getByText("Choose the branch.")).toHaveCount(4);
  await expect(page.getByText("Enter a 10-digit mobile number.")).toHaveCount(4);
  await expect(page.getByLabel("Mobile number").first()).toBeFocused();
  for (const index of [0, 1, 2, 3]) await fillMember(page, index);
  await page.getByRole("button", { name: "Back" }).click();
  await page.getByText("5 members", { exact: true }).click();
  await next(page);
  await expect(page.getByRole("group", { name: /Team member/i })).toHaveCount(5);
  await expect(page.getByLabel("Full name").nth(3)).toHaveValue("Student Number 4");
  await fillMember(page, 4);
  await page.getByLabel("Roll number").nth(4).fill("26PA5A1200");
  await next(page);
  await expect(page.getByText("Member 1 already has this roll number.")).toBeVisible();
  await checkScreens(page, "step2");
  await page.getByLabel("Roll number").nth(4).fill("26PA5A1204");
  await page.reload();
  await expect(page.getByLabel("Team name")).toHaveValue("Torque Titans");
  await next(page);
  await expect(page.getByLabel("Full name").nth(4)).toHaveValue("Student Number 5");
  await next(page);

  // ---- Step 3: review, edit and come back
  await expect(heading(page, "Review and pay")).toBeVisible();
  await expect(page.getByTestId("payment-amount")).toHaveText("₹250");
  for (const text of ["Torque Titans", "5 members", "Student Number 5"]) {
    await expect(page.getByText(text, { exact: true }).first()).toBeVisible();
  }
  // Nothing about the payment is typed in or uploaded here
  await expect(page.locator("form input")).toHaveCount(0);
  await checkScreens(page, "step3");
  await page.getByRole("button", { name: "Edit team details" }).click();
  await expect(page.getByLabel("Team name")).toHaveValue("Torque Titans");
  await next(page);
  await next(page);

  // ---- No connection, a declined card and a closed window register nobody and lose nothing
  const pay = page.getByRole("button", { name: "Pay ₹250" });
  const teams = () => server.db.collection("event_registrations").countDocuments({});
  await page.route("**/api/create-order", (route) => route.abort(), { times: 1 });
  await pay.click();
  await expect(page.getByText(/Could not reach the server/)).toBeVisible();
  await pay.dblclick();
  await page.getByRole("button", { name: "Test: fail" }).click();
  await page.getByRole("button", { name: "Test: close" }).click();
  await expect(page.getByText(/Your bank declined the payment\. Your team is not registered yet/)).toBeVisible();
  await expect(pay).toBeEnabled();
  expect(await teams()).toBe(0);
  const options = await page.evaluate(() => (window as unknown as { checkoutOptions: Record<string, unknown> }).checkoutOptions);
  expect(options).toMatchObject({ key: server.razorpay.keyId, amount: 25_000, currency: "INR", prefill: { contact: "9848012300" } });

  // ---- The payment goes through; the first answer of the server is lost on the way
  await page.route("**/api/verify-payment", (route) => route.abort(), { times: 1 });
  await pay.click();
  await page.getByRole("button", { name: "Test: pay" }).click();
  await expect(heading(page, "Your team is registered")).toBeVisible();
  await expect(page.getByText("Your payment went through and your team has its place.")).toBeVisible();
  await expect(page.getByText(/^NEXORA-[A-Z2-9]{6}$/)).toBeVisible();
  await expect(page.getByTestId("team-pass-card").getByText("NEXORA-T001")).toBeVisible();
  // The confirmation stays after the page has refreshed itself in the background
  await page.waitForTimeout(1_500);
  await expect(heading(page, "Your team is registered")).toBeVisible();
  const group = page.getByTestId("whatsapp-group").getByRole("link", { name: "Open WhatsApp group" });
  await expect(group).toHaveAttribute("href", "https://chat.whatsapp.com/TestInviteCode123");
  expect(await teams()).toBe(1);
  expect(server.razorpay.orders).toHaveLength(1);
  const stored = (await server.db.collection("event_registrations").findOne({}))!;
  expect(stored.team_members).toHaveLength(5);
  expect(stored).toMatchObject({ status: "confirmed", payment: { provider: "razorpay", status: "verified", amount: 250 } });
  await checkScreens(page, "step4");
  await page.goto("/profile");
  await expect(page.getByText("Torque Titans").first()).toBeVisible();

  // ---- The club sees the payment and cannot overrule Razorpay
  const staff = await openAs(browser, "moderator", `/admin/registrations?event=${eventId}`);
  await staff.getByRole("button", { name: /^Review/ }).click();
  const reviewer = staff.getByRole("dialog", { name: /Registration of Torque Titans/ });
  await expect(reviewer.getByText(stored.payment.reference)).toBeVisible();
  await expect(reviewer.getByText("Paid with Razorpay")).toBeVisible();
  await expect(reviewer.getByRole("button", { name: /(Reject|Verify) payment/ })).toHaveCount(0);
  await staff.screenshot({ path: path.join(SHOTS, "cms-razorpay-1280.png") });

  // ---- An entry from before online payment, with a screenshot, can still be checked
  const receipt = await picture("RECEIPT", 540, 1100);
  await server.db.collection("payment_proofs").insertOne({
    id: "proof-earlier-screenshot", owner_email: stored.email, event_id: eventId, registration_id: stored.id,
    file_name: "receipt.png", mime_type: "image/png", size_bytes: receipt.length, data: new Binary(receipt),
    created_at: new Date().toISOString(),
  });
  await server.db.collection("event_registrations").updateOne({ id: stored.id }, {
    $set: {
      status: "pending",
      payment: {
        amount: 250, reference: "UTR 412356789012", reference_key: "UTR412356789012", proof_id: "proof-earlier-screenshot",
        proof_name: "receipt.png", status: "pending", submitted_at: new Date().toISOString(), history: [],
      },
    },
  });
  await staff.reload();

  // ---- A moderator rejects it and the team pays online instead
  await staff.getByPlaceholder("Search records...").fill("26PA5A1204");
  await expect(staff.getByRole("heading", { name: "Torque Titans (5 members)" })).toBeVisible();
  await expect(staff.getByText("Payment Pending verification")).toBeVisible();
  await staff.getByRole("button", { name: /^Review/ }).click();
  await expect(reviewer.getByText("Student Number 5")).toBeVisible();
  await expect(reviewer.getByRole("link", { name: "9848012304" })).toHaveAttribute("href", "tel:+919848012304");
  await expect
    .poll(() => reviewer.getByAltText(/Payment screenshot of/).evaluate((el: HTMLImageElement) => el.naturalHeight))
    .toBe(1100);
  for (const width of [320, 768, 1280]) {
    await staff.setViewportSize({ width, height: 900 });
    const { violations } = await new AxeBuilder({ page: staff }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
    expect(violations.map((v) => `review ${width}: ${v.id}: ${v.nodes[0].html.slice(0, 160)}`)).toEqual([]);
    expect(await reviewer.evaluate((el) => [...el.querySelectorAll("*")].filter((n) => ["auto", "scroll"].includes(getComputedStyle(n).overflowX) && n.scrollWidth > n.clientWidth + 1).length)).toBe(0);
    await staff.screenshot({ path: path.join(SHOTS, `cms-review-${width}.png`) });
  }
  await reviewer.getByRole("button", { name: "Reject payment" }).click();
  await reviewer.getByRole("button", { name: "Reject payment" }).click();
  await expect(reviewer.getByText("Tell the team what to correct, in a few words.")).toBeVisible();
  await reviewer.getByLabel("Reason for rejection").fill("The reference does not match.");
  await reviewer.getByRole("button", { name: "Reject payment" }).click();
  await expect(reviewer.getByText("Rejected", { exact: true })).toBeVisible();
  await reviewer.getByLabel("Internal notes").fill("Asked the treasurer.");
  await reviewer.getByRole("button", { name: "Save notes" }).click();
  await expect.poll(async () => (await server.db.collection("event_registrations").findOne({}))?.internal_notes).toBe("Asked the treasurer.");

  await page.goto("/events/nexora/register");
  await expect(page.getByText("The reference does not match.")).toBeVisible();
  await expect(page.getByText("Asked the treasurer.")).toHaveCount(0);
  await expect(group).toHaveCount(0);
  await page.getByRole("button", { name: "Pay online" }).click();
  await expect(heading(page, "Review and pay")).toBeVisible();
  await pay.click();
  await page.getByRole("button", { name: "Test: pay" }).click();
  await expect(heading(page, "Your team is registered")).toBeVisible();
  const second = (await server.db.collection("event_registrations").findOne({}))!.payment.reference as string;

  await staff.reload();
  const [download] = await Promise.all([
    staff.waitForEvent("download"),
    staff.getByRole("link", { name: "Export CSV" }).click(),
  ]);
  const csv = fs.readFileSync(await download.path(), "utf8");
  expect(csv).toContain(second);
  expect(csv).toContain("Student Number 5");
  await page.reload();
  await expect(page.getByText("Your payment went through and your team has its place.")).toBeVisible();
  await expect(group).toBeVisible();

  // ---- The approved team gets a number and a QR code, and anybody who scans it sees the team
  const card = page.getByTestId("team-pass-card");
  await expect(card.getByText("NEXORA-T001")).toBeVisible();
  await checkScreens(page, "approved");
  const shot = await sharp(await card.getByRole("img", { name: /QR code of team/ }).screenshot({ scale: "css" }))
    .resize({ width: 800 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const scanned = jsQR(new Uint8ClampedArray(shot.data), shot.info.width, shot.info.height);
  const phone = await openAs(browser, "visitor", new URL(scanned!.data).pathname, 390);
  await expect(phone.getByRole("heading", { level: 1, name: "Torque Titans" })).toBeVisible();
  for (const text of ["NEXORA-T001", "Approved team", "Student Number 5", "Leader"]) {
    await expect(phone.getByText(text, { exact: true })).toBeVisible();
  }
  await expect(phone.getByText(/984801230/)).toHaveCount(0);
  await checkScreens(phone, "pass");
  const [saved] = await Promise.all([page.waitForEvent("download"), card.getByRole("link", { name: "Download QR code" }).click()]);
  expect(saved.suggestedFilename()).toBe("NEXORA-T001.png");
  await staff.getByRole("button", { name: /^Review/ }).click();
  await expect(reviewer.getByText("NEXORA-T001")).toBeVisible();
  await reviewer.getByRole("button", { name: "Close registration" }).click();

  // ---- Closing and reopening
  const setStatus = (registration_status: string) =>
    server.cms("admin", { resource: "events", action: "update", id: eventId, payload: { registration_status } });
  await setStatus("closed");
  const other = await openAs(browser, "editor", "/events/nexora/register", 390);
  await expect(other.getByText(/Registration for NEXORA is closed/)).toBeVisible();
  await other.goto("/events/nexora");
  await expect(other.getByRole("link", { name: "Register your team" })).toHaveCount(0);
  await setStatus("open");
  await other.goto("/events/nexora/register");
  await expect(other.getByLabel("Team name")).toBeVisible();
  expect(problems).toEqual([]);
});
