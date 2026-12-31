import jsQR from "jsqr";
import { Binary } from "mongodb";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { announceNexora, createNexoraDraft } from "../../scripts/create-nexora-draft.mjs";
import { sampleEvent, startTestServer, type TestRole, type TestServer } from "../helpers/test-server";

let server: TestServer;
let eventId = "";
const FEE = 250;
const GROUP = "https://chat.whatsapp.com/TestInviteCode123";
type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const cookie = (role: TestRole) => ({ Cookie: `bc_member_jwt=${server.tokens[role]}` });
async function post(path: string, role: TestRole | null, body: unknown, headers: Record<string, string> = {}) {
  const res = await fetch(server.base + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(role ? cookie(role) : {}), ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as Json };
}
const order = (role: TestRole | null, body: Json, headers?: Record<string, string>) =>
  post("/api/create-order", role, body, headers);
const verify = (body: unknown, headers?: Record<string, string>) => post("/api/verify-payment", null, body, headers);
const members = (size: number, prefix = "26PA5A1") =>
  Array.from({ length: size }, (_, i) => ({
    full_name: `Student ${i + 1}`,
    phone: `984801230${i}`,
    roll_number: `${prefix}${200 + i}`,
    year_of_study: "1st Year",
    branch: "CSE",
  }));
const entry = (extra: Json = {}): Json => ({
  event_id: eventId,
  submission_key: "attempt-0001",
  team_name: "Torque Titans",
  members: members(4),
  ...extra,
});
const update = (id: string, payload: Json) =>
  server.cms("admin", { resource: "events", action: "update", id, payload });
const review = (role: TestRole, id: string, payload: Json, expectedUpdatedAt?: string) =>
  server.cms(role, { resource: "registrations", action: "update", id, payload, expectedUpdatedAt });
const regs = () => server.db.collection("event_registrations");
const proofs = () => server.db.collection("payment_proofs");
const proofStatus = async (role: TestRole | null, id: string) =>
  fetch(`${server.base}/api/registrations/payment-proof/${id}`, { headers: role ? cookie(role) : {} });

beforeAll(async () => {
  server = await startTestServer(3112, "buildclub_team_test");
  await createNexoraDraft(server.db);
  eventId = (await server.db.collection("events").findOne({ slug: "nexora" }))!.id;
}, 40_000);
afterAll(async () => {
  await server?.stop();
});

// The steps build on each other, like a real registration
describe("NEXORA registration", () => {
  const proof = "proof-earlier-screenshot";
  let regId = "";
  let paymentId = "";

  it("creates the draft once and keeps it private", async () => {
    expect(await createNexoraDraft(server.db)).toBe(false);
    expect(await server.db.collection("events").countDocuments({ slug: "nexora" })).toBe(1);
    for (const path of ["/events/nexora", "/events/nexora/register"]) {
      expect((await fetch(server.base + path)).status, path).toBe(404);
    }
    expect((await order("student", entry())).status).toBe(404);
  });

  it("can be announced early without opening registration", async () => {
    expect(await announceNexora(server.db)).toBe(true);
    expect(await announceNexora(server.db)).toBe(false);
    const read = async (path: string) => (await fetch(server.base + path)).text();
    const page = await read("/events/nexora");
    for (const text of ["Registration opens soon", "To be announced", "Maximum: 5 members"]) expect(page).toContain(text);
    expect(page).not.toContain("Register your team");
    expect(await read("/events/nexora/register")).toContain("has not opened yet");
    expect((await order("student", entry())).json.error).toMatch(/not opened yet/);
    expect((await update(eventId, { registration_status: "open" })).status).toBe(400);
  });

  it("cannot open registration before the fee is set", async () => {
    const details = sampleEvent("nexora", { title: "NEXORA", capacity: null, is_published: true });
    const early = await update(eventId, details);
    expect(early.status).toBe(400);
    expect(early.json.fieldErrors).toMatchObject({ payment_amount: expect.any(String) });
    const editor = await server.cms("editor", {
      resource: "events", action: "update", id: eventId, payload: { payment_amount: 1 },
    });
    expect(editor.status).toBe(400);
    expect(editor.json.error).toMatch(/Only an administrator/);
    const live = await update(eventId, {
      ...details, payment_amount: FEE,
    });
    expect(live.status, JSON.stringify(live.json)).toBe(200);
    expect(live.json.data).toMatchObject({ team_min_size: 4, team_max_size: 5 });
    // An editor still edits the rest of a paid event
    const text = await server.cms("editor", {
      resource: "events", action: "update", id: eventId, payload: { notice: "Bring your ID card.", payment_amount: FEE },
    });
    expect(text.status).toBe(200);
  });

  it("keeps the WhatsApp group private", async () => {
    for (const wrong of ["https://evil.example/join", "javascript:alert(1)", "http://chat.whatsapp.com/abc", "https://chat.whatsapp.com.evil.example/a"]) {
      const res = await update(eventId, { whatsapp_url: wrong });
      expect(res.status, wrong).toBe(400);
      expect(res.json.fieldErrors, wrong).toHaveProperty("whatsapp_url");
    }
    expect((await update(eventId, { whatsapp_url: GROUP })).status).toBe(200);
    for (const path of ["/", "/events", "/events/nexora", "/events/nexora/register"]) {
      for (const role of [null, "student"] as const) {
        const html = await (await fetch(server.base + path, { headers: role ? cookie(role) : {} })).text();
        expect(html, `${path} ${role}`).not.toContain("chat.whatsapp.com");
      }
    }
  });

  it("refuses incomplete, oversized and duplicate teams before any payment", async () => {
    expect((await order(null, entry())).status).toBe(401);
    expect((await order("student", entry(), { Origin: "https://evil.example" })).status).toBe(403);
    for (const size of [3, 6]) {
      const res = await order("student", entry({ members: members(size) }));
      expect(res.status).toBe(400);
      expect(res.json.fieldErrors.members).toMatch(/4 to 5/);
    }
    const twice = members(4);
    twice[2].roll_number = twice[0].roll_number.toLowerCase();
    expect((await order("student", entry({ members: twice }))).json.fieldErrors).toHaveProperty(["members.2.roll_number"]);
    const phones = ["", "12345", "5848012345", "98480123456"];
    const unreachable = await order("student", entry({ members: members(4).map((m, n) => ({ ...m, phone: phones[n] })) }));
    expect(unreachable.status).toBe(400);
    phones.forEach((phone, n) => expect(unreachable.json.fieldErrors[`members.${n}.phone`], phone).toBe("Enter a 10-digit mobile number."));
    expect(server.razorpay.orders).toHaveLength(0);
    // The way for events without a fee is not a way around the payment
    const free = await post("/api/registrations/team", "student", entry());
    expect(free.status).toBe(400);
    expect(free.json.error).toMatch(/registration fee/);
    expect(await regs().countDocuments({})).toBe(0);
  });

  it("says so when Razorpay refuses the keys or cannot be reached", async () => {
    server.razorpay.failWith = 401;
    expect((await order("student", entry())).status).toBe(401);
    server.razorpay.failWith = 502;
    const down = await order("student", entry());
    expect(down.status).toBe(500);
    expect(down.json.error).toMatch(/could not be reached/);
    server.razorpay.failWith = null;
    expect(await server.db.collection("payment_orders").countDocuments({})).toBe(0);
  });

  it("charges the fee from the CMS, whatever the browser asks for, and reuses an unpaid order", async () => {
    const first = await order("student", entry({ amount: 100, payment_amount: 1, currency: "USD" }));
    expect(first.status, JSON.stringify(first.json)).toBe(201);
    expect(first.json).toEqual({
      order_id: expect.stringMatching(/^order_/), amount: FEE * 100, currency: "INR", key_id: server.razorpay.keyId,
    });
    expect(server.razorpay.orders[0]).toMatchObject({ amount: FEE * 100, currency: "INR" });
    const again = await order("student", entry({ team_name: "Torque Titans" }));
    expect(again.json.order_id).toBe(first.json.order_id);
    expect(server.razorpay.orders).toHaveLength(1);
    // Nothing is booked and nothing is given away before the payment
    expect(await regs().countDocuments({})).toBe(0);
    expect(JSON.stringify(first.json)).not.toContain(server.razorpay.secret);
  });

  it("registers nobody without a genuine signature", async () => {
    const orderId = server.razorpay.orders[0].id;
    const good = server.razorpay.pay("order_somebodyelse");
    const fake = { ...good, razorpay_order_id: orderId };
    const wrong: Array<[unknown, number]> = [
      [null, 400], [{}, 400],
      [{ ...fake, razorpay_signature: "" }, 400],
      [{ ...fake, razorpay_payment_id: undefined }, 400],
      [{ ...fake, razorpay_order_id: { $ne: null } }, 400],
      [fake, 400],
      [{ ...fake, razorpay_signature: "0".repeat(64) }, 400],
      [{ ...fake, razorpay_signature: "zz" }, 400],
      // Signed, but no team started this order here
      [good, 404],
    ];
    for (const [body, status] of wrong) expect((await verify(body)).status, JSON.stringify(body)).toBe(status);
    expect((await verify(good, { Origin: "https://evil.example" })).status).toBe(403);
    expect(await regs().countDocuments({})).toBe(0);
  });

  it("stores one confirmed team even when the payment is reported several times at once", async () => {
    const team = members(4);
    team[0].phone = "+91 98480-12300";
    team[1].phone = "098480 12301";
    const { json } = await order("student", entry({ members: team, status: "waitlisted", payment: { status: "verified" } }));
    const paid = server.razorpay.pay(json.order_id);
    paymentId = paid.razorpay_payment_id;
    const results = await Promise.all([1, 2, 3, 4, 5, 6].map(() => verify(paid)));
    expect(results.map((r) => r.status), JSON.stringify(results.map((r) => r.json.error))).toEqual(Array(6).fill(200));
    expect(new Set(results.map((r) => r.json.registration.id)).size).toBe(1);
    expect(results.every((r) => r.json.groupLink === GROUP && r.json.success)).toBe(true);
    const stored = (await regs().find({}).toArray())[0];
    regId = stored.id;
    expect(await regs().countDocuments({})).toBe(1);
    expect(stored).toMatchObject({
      status: "confirmed", team_name: "Torque Titans", email: "qa-student@vishnu.edu.in", phone: "9848012300",
      payment: { provider: "razorpay", status: "verified", amount: FEE, reference: paymentId, order_id: json.order_id },
      pass: { team_id: "NEXORA-T001" },
    });
    expect(stored.team_members.map((m: Json) => m.phone)).toEqual(["9848012300", "9848012301", "9848012302", "9848012303"]);
    expect(stored.code).toMatch(/^NEXORA-[A-Z2-9]{6}$/);
    expect((await server.db.collection("events").findOne({ id: eventId }))!.registered_count).toBe(1);
    // The answers now live in the registration only
    const kept = await server.db.collection("payment_orders").findOne({ order_id: json.order_id });
    expect(kept).toMatchObject({ status: "paid", team: null, registration_id: regId });
    expect(kept!.expires_at).toBeUndefined();

    const register = async (role: TestRole) =>
      (await fetch(`${server.base}/events/nexora/register`, { headers: cookie(role) })).text();
    expect(await register("student")).toContain(GROUP);
    expect(await register("editor")).not.toContain("chat.whatsapp.com");
    expect((await order("student", entry({ submission_key: "attempt-0002" }))).status).toBe(409);
    const single = await post("/api/registrations", "editor", {
      event_id: eventId, full_name: "Solo Student", email: "qa-editor@vishnu.edu.in",
    });
    expect(single.status).toBeGreaterThanOrEqual(400);
  });

  it("finishes a payment whose browser never came back, and never charges twice", async () => {
    const lost = async (role: TestRole, prefix: string) => {
      const { json } = await order(role, entry({ members: members(4, prefix), team_name: `Lost ${role}` }));
      server.razorpay.pay(json.order_id);
    };
    // By opening the registration page again
    await lost("moderator", "26PA5A7");
    const html = await (await fetch(`${server.base}/events/nexora/register`, { headers: cookie("moderator") })).text();
    expect(html).toContain("NEXORA-T002");
    // By pressing the button again
    await lost("editor", "26PA5A8");
    const before = server.razorpay.orders.length;
    const again = await order("editor", entry({ members: members(4, "26PA5A8") }));
    expect(again.status).toBe(200);
    expect(again.json.registration).toMatchObject({ status: "confirmed", team_name: "Lost editor" });
    expect(server.razorpay.orders).toHaveLength(before);
    await regs().deleteMany({ team_name: /^Lost/ });
  });

  it("keeps reviewers from overruling Razorpay", async () => {
    for (const payment_decision of ["rejected", "pending"]) {
      const res = await review("admin", regId, { payment_decision, rejection_reason: "No reason." });
      expect(res.status).toBe(400);
      expect(res.json.error).toMatch(/Razorpay/);
    }
    // From here on the entry is one from before online payment, with a screenshot to check
    await proofs().insertOne({
      id: proof, owner_email: "qa-student@vishnu.edu.in", event_id: eventId, registration_id: regId,
      file_name: "pay.png", mime_type: "image/png", size_bytes: 3, data: new Binary(Buffer.from("png")),
      created_at: new Date().toISOString(),
    });
    await regs().updateOne({ id: regId }, {
      $set: {
        status: "pending",
        payment: {
          amount: FEE, reference: "UTR 412356789012", reference_key: "UTR412356789012", proof_id: proof, proof_name: "pay.png",
          status: "pending", submitted_at: new Date().toISOString(), history: [{ at: "2026-01-01", by: "team", action: "submitted" }],
        },
      },
    });
  });

  it("shows the screenshot to its owner and to reviewers only, never publicly", async () => {
    const expected: Array<[TestRole | null, number]> = [
      [null, 401], ["editor", 404], ["student", 200], ["moderator", 200], ["admin", 200], ["super_admin", 200],
    ];
    for (const [role, status] of expected) {
      const res = await proofStatus(role, proof);
      expect(res.status, String(role)).toBe(status);
      expect(res.headers.get("cache-control")).toContain("no-store");
    }
    expect((await fetch(`${server.base}/api/media/${proof}`, { headers: cookie("admin") })).status).toBe(404);
    const optimizer = await fetch(
      `${server.base}/_next/image?w=640&q=75&url=${encodeURIComponent(`/api/registrations/payment-proof/${proof}`)}`,
      { headers: cookie("student") }
    );
    expect(optimizer.ok).toBe(false);
    const cms = await fetch(`${server.base}/api/admin/resource`, { headers: cookie("editor") });
    expect(await cms.text()).not.toContain(proof);
  });

  it("only lets reviewers decide, needs a reason to reject and records who did what", async () => {
    for (const role of ["student", "editor"] as const) {
      expect((await review(role, regId, { payment_decision: "verified" })).status, role).toBe(403);
    }
    expect((await review("moderator", regId, { status: "confirmed" })).json.error).toMatch(/Verify the payment/);
    expect((await review("moderator", regId, { payment_decision: "rejected" })).json.fieldErrors).toHaveProperty("rejection_reason");
    expect((await review("moderator", regId, { payment_decision: "verified" }, "2020-01-01T00:00:00.000Z")).status).toBe(409);
    const rejected = await review("moderator", regId, {
      payment_decision: "rejected", rejection_reason: "The amount is wrong.", internal_notes: "Called the leader.",
    });
    expect(rejected.status, JSON.stringify(rejected.json)).toBe(200);
    const stored = await regs().findOne({ id: regId });
    expect(stored!.payment).toMatchObject({
      status: "rejected", rejection_reason: "The amount is wrong.", reviewed_by: "qa-moderator@vishnu.edu.in",
    });
    const page = await (await fetch(`${server.base}/events/nexora/register`, { headers: cookie("student") })).text();
    expect(page).toContain("The amount is wrong.");
    expect(page).not.toContain("Called the leader.");
    expect(page).not.toContain("chat.whatsapp.com");
    expect(page).not.toContain("qa-moderator@vishnu.edu.in");
  });

  it("confirms the team when the payment is verified and takes it back when it is not", async () => {
    expect((await review("moderator", regId, { payment_decision: "verified" })).status).toBe(200);
    const event = () => server.db.collection("events").findOne({ id: eventId });
    expect(await regs().findOne({ id: regId })).toMatchObject({ status: "confirmed", payment: { status: "verified" } });
    expect((await event())!.registered_count).toBe(1);
    await review("admin", regId, { payment_decision: "rejected", rejection_reason: "Payment was reversed." });
    expect((await regs().findOne({ id: regId }))!.status).toBe("pending");
    expect((await event())!.registered_count).toBe(0);
    await review("admin", regId, { payment_decision: "verified" });
    const history = (await regs().findOne({ id: regId }))!.payment.history;
    expect(history.map((h: Json) => h.action)).toEqual([
      "submitted", "rejected", "verified", "rejected", "verified",
    ]);
    expect(history.every((h: Json) => h.at && h.by)).toBe(true);
  });

  it("gives an approved team one number and one QR code that show the team, and nothing private", async () => {
    const pass = (await regs().findOne({ id: regId }))!.pass;
    // Approved, taken back and approved again above: still the first number
    expect(pass.team_id).toBe("NEXORA-T001");
    expect(pass.token).toMatch(/^[A-Za-z0-9_-]{24}$/);
    const page = `${server.base}/team-pass/${pass.token}`;
    const code = `${server.base}/api/team-pass/${pass.token}/qr`;

    const res = await fetch(page);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    const html = await res.text();
    for (const text of ["NEXORA-T001", "Torque Titans", "Student 4", "26PA5A1203", "noindex"]) expect(html).toContain(text);
    for (const secret of ["984801230", "chat.whatsapp.com", "qa-student@vishnu.edu.in", "412356789012", "Called the leader", proof, regId]) expect(html).not.toContain(secret);

    const picture = await sharp(Buffer.from(await (await fetch(code)).arrayBuffer())).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const scanned = jsQR(new Uint8ClampedArray(picture.data), picture.info.width, picture.info.height);
    expect(new URL(scanned!.data).pathname).toBe(`/team-pass/${pass.token}`);

    for (const wrong of ["x", "A".repeat(24), "NEXORA-T001"]) {
      expect((await fetch(`${server.base}/team-pass/${wrong}`)).status, wrong).toBe(404);
      expect((await fetch(`${server.base}/api/team-pass/${wrong}/qr`)).status, wrong).toBe(404);
    }

    // Taking the approval back switches the pass off, approving again switches it on
    await review("admin", regId, { payment_decision: "rejected", rejection_reason: "Payment was reversed." });
    const off = await (await fetch(page)).text();
    expect(off).toContain("This pass is not active");
    for (const text of ["Torque Titans", "Student 4", "26PA5A1203"]) expect(off).not.toContain(text);
    expect((await fetch(code)).status).toBe(404);
    await review("admin", regId, { payment_decision: "verified" });
    expect((await regs().findOne({ id: regId }))!.pass).toEqual(pass);
    expect((await fetch(code)).status).toBe(200);
  });

  it("numbers teams that are approved at the same moment without repeating a number", async () => {
    const ids = [1, 2, 3, 4, 5].map((n) => `reg-parallel-${n}`);
    await regs().insertMany(
      ids.map((id) => ({
        id, event_id: eventId, email: `${id}@vishnu.edu.in`, full_name: "Student", team_name: id,
        team_members: members(4), status: "pending", created_at: new Date().toISOString(),
      }))
    );
    // Each one is even approved twice
    const replies = await Promise.all([...ids, ...ids].map((id) => review("moderator", id, { status: "confirmed" })));
    expect(replies.every((r) => r.status === 200)).toBe(true);
    const stored = await regs().find({ id: { $in: ids } }).toArray();
    expect(new Set(stored.map((r) => r.pass.team_id)).size).toBe(5);
    expect(new Set(stored.map((r) => r.pass.token)).size).toBe(5);
    await regs().deleteMany({ id: { $in: ids } });
  });

  it("exports teams, members and payment to CSV for reviewers only", async () => {
    const csv = (role: TestRole) =>
      fetch(`${server.base}/api/admin/registrations/export?eventId=${eventId}`, { headers: cookie(role) });
    expect((await csv("student")).status).toBe(403);
    expect((await csv("editor")).status).toBe(403);
    const text = await (await csv("moderator")).text();
    const [header, row] = text.split("\n");
    for (const name of ["Transaction Reference", "Payment Status", "Member 1 Name", "Member 1 Mobile", "Member 4 Branch", "Team ID"]) expect(header).toContain(name);
    for (const value of ["Torque Titans", "UTR 412356789012", "verified", "26PA5A1203", "9848012303", "NEXORA-T001", "/team-pass/"]) expect(row).toContain(value);
  });

  it("lets a team with a refused payment pay online, even after registration closed", async () => {
    await review("admin", regId, { payment_decision: "rejected", rejection_reason: "Not received." });
    await update(eventId, { registration_status: "closed" });
    const { json, status } = await order("student", entry({ submission_key: "attempt-0003" }));
    expect(status, JSON.stringify(json)).toBe(201);
    const done = await verify(server.razorpay.pay(json.order_id));
    expect(done.json.registration).toMatchObject({
      id: regId, status: "confirmed", pass: { team_id: "NEXORA-T001" }, payment: { provider: "razorpay", status: "verified" },
    });
    expect(done.json.registration).not.toHaveProperty("internal_notes");
  });

  it("closes, reopens and keeps late payers on the waiting list", async () => {
    const second = entry({ submission_key: "attempt-0009", members: members(5, "26PA5A9"), team_name: "Second Team" });
    const closed = await order("super_admin", second);
    expect(closed.status).toBe(400);
    expect(closed.json.error).toMatch(/closed/);
    await update(eventId, { registration_status: "open", capacity: 2 });
    const { json } = await order("super_admin", second);
    // The last place goes while this team is paying
    await update(eventId, { capacity: 1 });
    const full = await (await fetch(`${server.base}/events/nexora/register`, { headers: cookie("super_admin") })).text();
    expect(full).toContain("All team places are taken.");
    expect((await order("super_admin", second)).status).toBe(409);
    const late = await verify(server.razorpay.pay(json.order_id));
    expect(late.status, JSON.stringify(late.json)).toBe(200);
    expect(late.json.registration.status).toBe("waitlisted");
    expect(late.json.groupLink).toBeNull();
  });

  it("deletes the screenshots and orders together with the event", async () => {
    expect(await proofs().countDocuments({})).toBeGreaterThan(0);
    await server.cms("admin", { resource: "events", action: "delete", id: eventId });
    expect(await proofs().countDocuments({})).toBe(0);
    expect(await server.db.collection("payment_orders").countDocuments({})).toBe(0);
    expect(await regs().countDocuments({})).toBe(0);
  });
});
