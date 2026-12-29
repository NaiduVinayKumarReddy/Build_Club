import jsQR from "jsqr";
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
const image = (format: "png" | "jpeg" | "webp" | "gif" = "png") =>
  sharp({ create: { width: 300, height: 600, channels: 3, background: "#dceeee" } })
    .toFormat(format)
    .toBuffer();

async function upload(role: TestRole | null, data: Buffer, name = "pay.png", type = "image/png", event = eventId) {
  const form = new FormData();
  form.append("event_id", event);
  form.append("file", new File([new Uint8Array(data)], name, { type }));
  const res = await fetch(`${server.base}/api/registrations/payment-proof`, {
    method: "POST",
    headers: role ? cookie(role) : {},
    body: form,
  });
  return { status: res.status, json: (await res.json()) as Json };
}
async function submit(role: TestRole | null, body: Json, headers: Record<string, string> = {}) {
  const res = await fetch(`${server.base}/api/registrations/team`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(role ? cookie(role) : {}), ...headers },
    body: JSON.stringify(body),
  });
  return { status: res.status, json: (await res.json()) as Json };
}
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
  payment_reference: "UTR 412356789012",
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
});
afterAll(async () => {
  await server?.stop();
});

// The steps build on each other, like a real registration
describe("NEXORA registration", () => {
  let proof = "";
  let regId = "";

  it("creates the draft once and keeps it private", async () => {
    expect(await createNexoraDraft(server.db)).toBe(false);
    expect(await server.db.collection("events").countDocuments({ slug: "nexora" })).toBe(1);
    for (const path of ["/events/nexora", "/events/nexora/register"]) {
      expect((await fetch(server.base + path)).status, path).toBe(404);
    }
    expect((await upload("student", await image())).status).toBe(404);
    expect((await submit("student", entry())).status).toBe(404);
  });

  it("can be announced early without opening registration", async () => {
    expect(await announceNexora(server.db)).toBe(true);
    expect(await announceNexora(server.db)).toBe(false);
    const read = async (path: string) => (await fetch(server.base + path)).text();
    const page = await read("/events/nexora");
    for (const text of ["Registration opens soon", "To be announced", "Maximum: 5 members"]) expect(page).toContain(text);
    expect(page).not.toContain("Register your team");
    expect(await read("/events/nexora/register")).toContain("has not opened yet");
    expect((await submit("student", entry())).json.error).toMatch(/not opened yet/);
    expect((await upload("student", await image())).status).toBe(400);
    expect((await update(eventId, { registration_status: "open" })).status).toBe(400);
  });

  it("cannot open registration before the fee and QR code are set", async () => {
    const details = sampleEvent("nexora", { title: "NEXORA", capacity: null, is_published: true });
    const early = await update(eventId, details);
    expect(early.status).toBe(400);
    expect(early.json.fieldErrors).toMatchObject({
      payment_amount: expect.any(String),
      payment_qr: expect.any(String),
    });
    const editor = await server.cms("editor", {
      resource: "events", action: "update", id: eventId, payload: { payment_amount: 1, payment_qr: "/images/campus-studio.webp" },
    });
    expect(editor.status).toBe(400);
    expect(editor.json.error).toMatch(/Only an administrator/);
    const live = await update(eventId, {
      ...details, payment_amount: FEE, payment_qr: "/images/campus-studio.webp",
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

  it("accepts only real PNG, JPG and WebP screenshots from signed-in students", async () => {
    expect((await upload(null, await image())).status).toBe(401);
    expect((await upload("student", Buffer.from("<svg onload=alert(1)>".padEnd(50)))).status).toBe(400);
    expect((await upload("student", await image("gif"), "a.gif", "image/png")).status).toBe(400);
    expect((await upload("student", (await image()).subarray(0, 60))).status).toBe(400);
    expect((await upload("student", Buffer.alloc(5 * 1024 * 1024 + 1))).status).toBe(413);
    for (const format of ["jpeg", "webp", "png"] as const) {
      const ok = await upload("student", await image(format), `pay.${format}`, `image/${format}`);
      expect(ok.status, format).toBe(201);
      proof = ok.json.proof.id;
    }
    // Replaced screenshots do not pile up
    expect(await proofs().countDocuments({})).toBe(1);
  });

  it("refuses incomplete, oversized and duplicate teams, and other people's screenshots", async () => {
    expect((await submit(null, entry({ payment_proof_id: proof }))).status).toBe(401);
    expect((await submit("student", entry({ payment_proof_id: proof }), { Origin: "https://evil.example" })).status).toBe(403);
    for (const size of [3, 6]) {
      const res = await submit("student", entry({ members: members(size), payment_proof_id: proof }));
      expect(res.status).toBe(400);
      expect(res.json.fieldErrors.members).toMatch(/4 to 5/);
    }
    const twice = members(4);
    twice[2].roll_number = twice[0].roll_number.toLowerCase();
    expect((await submit("student", entry({ members: twice, payment_proof_id: proof }))).json.fieldErrors).toHaveProperty(["members.2.roll_number"]);
    const phones = ["", "12345", "5848012345", "98480123456"];
    const unreachable = await submit("student", entry({
      members: members(4).map((m, n) => ({ ...m, phone: phones[n] })), payment_reference: " ", payment_proof_id: proof,
    }));
    expect(unreachable.status).toBe(400);
    expect(unreachable.json.fieldErrors).toHaveProperty("payment_reference");
    phones.forEach((phone, n) => expect(unreachable.json.fieldErrors[`members.${n}.phone`], phone).toBe("Enter a 10-digit mobile number."));
    expect((await submit("student", entry())).json.fieldErrors).toHaveProperty("payment_proof_id");
    expect((await submit("moderator", entry({ payment_proof_id: proof }))).json.fieldErrors).toHaveProperty("payment_proof_id");
    expect(await regs().countDocuments({})).toBe(0);
  });

  it("stores one registration even when it is sent several times at once", async () => {
    const team = members(4);
    team[0].phone = "+91 98480-12300";
    team[1].phone = "098480 12301";
    const body = entry({ members: team, payment_proof_id: proof, payment: { status: "verified" }, status: "confirmed" });
    const results = await Promise.all([1, 2, 3, 4, 5, 6].map(() => submit("student", body)));
    expect(results.every((r) => r.status === 200 || r.status === 201)).toBe(true);
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
    expect(new Set(results.map((r) => r.json.registration.id)).size).toBe(1);
    const stored = (await regs().find({}).toArray())[0];
    regId = stored.id;
    expect(await regs().countDocuments({})).toBe(1);
    expect(stored).toMatchObject({
      status: "pending", team_name: "Torque Titans", email: "qa-student@vishnu.edu.in",
      payment: { status: "pending", amount: FEE, reference: "UTR 412356789012", proof_id: proof },
    });
    expect(stored.team_members).toHaveLength(4);
    expect(stored.team_members.map((m: Json) => m.phone)).toEqual(["9848012300", "9848012301", "9848012302", "9848012303"]);
    expect(stored.phone).toBe("9848012300");
    // The team that sent its payment gets the group, nobody else does
    expect(results.every((r) => r.json.groupLink === GROUP)).toBe(true);
    const register = async (role: TestRole) =>
      (await fetch(`${server.base}/events/nexora/register`, { headers: cookie(role) })).text();
    expect(await register("student")).toContain(GROUP);
    expect(await register("editor")).not.toContain("chat.whatsapp.com");
    expect(stored.code).toMatch(/^NEXORA-[A-Z2-9]{6}$/);
    const file = await proofs().findOne({ id: proof });
    expect(file!.registration_id).toBe(regId);
    expect(file!.expires_at).toBeUndefined();
    // Another attempt is a second entry, which is refused; so is the one-person form
    expect((await submit("student", { ...body, submission_key: "attempt-0002" })).status).toBe(409);
    const single = await fetch(`${server.base}/api/registrations`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...cookie("editor") },
      body: JSON.stringify({ event_id: eventId, full_name: "Solo Student", email: "qa-editor@vishnu.edu.in" }),
    });
    expect(single.status).toBeGreaterThanOrEqual(400);
  });

  it("refuses a reference that another team already used, however it is written", async () => {
    const other = await upload("super_admin", await image());
    const res = await submit("super_admin", entry({
      members: members(5, "26PA5A9"), payment_reference: "utr-4123-5678-9012", payment_proof_id: other.json.proof.id,
    }));
    expect(res.status).toBe(400);
    expect(res.json.fieldErrors.payment_reference).toMatch(/already used/);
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

  it("lets the team correct a rejected payment, even after registration closed", async () => {
    await update(eventId, { registration_status: "closed" });
    const next = await upload("student", await image("jpeg"), "second.jpg", "image/jpeg");
    expect(next.status).toBe(201);
    const res = await submit("student", entry({
      submission_key: "attempt-0003", payment_reference: "UTR 999988887777", payment_proof_id: next.json.proof.id,
    }));
    expect(res.status, JSON.stringify(res.json)).toBe(200);
    expect(res.json.registration).toMatchObject({ id: regId, payment: { status: "pending", rejection_reason: null } });
    expect(res.json.registration).not.toHaveProperty("internal_notes");
    expect((await proofStatus("student", proof)).status).toBe(404);
    proof = next.json.proof.id;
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
      "submitted", "rejected", "submitted", "verified", "rejected", "verified",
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
    for (const secret of ["984801230", "chat.whatsapp.com", "qa-student@vishnu.edu.in", "999988887777", "Called the leader", proof, regId]) expect(html).not.toContain(secret);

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
    for (const value of ["Torque Titans", "UTR 999988887777", "verified", "26PA5A1203", "9848012303", "NEXORA-T001", "/team-pass/"]) expect(row).toContain(value);
  });

  it("closes, reopens and keeps late payers on the waiting list", async () => {
    const attempt = async () => {
      const file = await upload("super_admin", await image());
      return submit("super_admin", entry({
        submission_key: "attempt-0009", members: members(5, "26PA5A9"), team_name: "Second Team",
        payment_reference: "555544443333", payment_proof_id: file.json.proof?.id ?? proof,
      }));
    };
    const closed = await attempt();
    expect(closed.status).toBe(400);
    expect(closed.json.error).toMatch(/closed/);
    await update(eventId, { registration_status: "open", capacity: 1 });
    const full = await (await fetch(`${server.base}/events/nexora/register`, { headers: cookie("super_admin") })).text();
    expect(full).toContain("All team places are taken.");
    const late = await attempt();
    expect(late.status, JSON.stringify(late.json)).toBe(201);
    expect(late.json.registration.status).toBe("waitlisted");
    expect(late.json.groupLink).toBeNull();
  });

  it("deletes the screenshots together with the event", async () => {
    expect(await proofs().countDocuments({})).toBeGreaterThan(0);
    await server.cms("admin", { resource: "events", action: "delete", id: eventId });
    expect(await proofs().countDocuments({})).toBe(0);
    expect(await regs().countDocuments({})).toBe(0);
  });
});
