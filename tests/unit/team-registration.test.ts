import { describe, expect, it } from "vitest";
import { NEXORA_ANNOUNCEMENT, nexoraDraft } from "../../scripts/create-nexora-draft.mjs";
import type { ClubEvent } from "@/lib/types/domain";
import { checkEventDraft, duplicateEventDraft, toEventDraft } from "@/lib/utilities/event-draft";
import { getRegistrationState } from "@/lib/utilities/event-time";
import { overallStatus } from "@/lib/utilities/registration-status";
import { eventRuleErrors } from "@/lib/validations/event-rules";
import { fieldErrorsFrom } from "@/lib/validations/messages";
import { adminEventDraftSchema } from "@/lib/validations/schemas";
import {
  normalizePhone,
  paymentReferenceKey,
  teamRegistrationSchema,
  teamRules,
} from "@/lib/validations/team-registration";

const event = nexoraDraft() as unknown as ClubEvent;
const rules = teamRules(event)!;
const member = (n: number) => ({
  full_name: `Member ${n}`,
  phone: `984801230${n}`,
  roll_number: `26pa5a12${10 + n}`,
  year_of_study: "2nd Year",
  branch: "ECE",
});
const team = (size: number, extra: object = {}) => ({
  event_id: "evt-1",
  submission_key: "attempt-0001",
  team_name: "  Torque   Titans ",
  members: Array.from({ length: size }, (_, i) => member(i)),
  payment_reference: " 4123 5678-9012 ",
  payment_proof_id: "proof-12345678",
  ...extra,
});
const errorsOf = (input: unknown, paid = true) =>
  fieldErrorsFrom(teamRegistrationSchema(rules, paid).safeParse(input).error?.issues ?? []);

describe("NEXORA draft", () => {
  it("asks for exactly four or five members, stays private and invents nothing", () => {
    expect(rules).toEqual({
      min: 4,
      max: 5,
      fields: ["full_name", "phone", "roll_number", "year_of_study", "branch"],
    });
    expect(event.is_published).toBe(false);
    for (const key of ["summary", "description", "event_date_label", "venue", "eligibility", "cover_image", "payment_qr"] as const) {
      expect(event[key], key).toBe("");
    }
    expect(event.payment_amount).toBeNull();
    expect(event.starts_at).toBeNull();
  });

  it("opens in the editor and can be saved as a draft, but not published without a fee and code", () => {
    expect(adminEventDraftSchema.safeParse(event).success).toBe(true);
    const draft = toEventDraft(event);
    expect(checkEventDraft(draft, false)).toEqual({});
    expect(checkEventDraft({ ...draft, registration_status: "open" }, true)).toMatchObject({
      payment_amount: expect.any(String),
      payment_qr: expect.any(String),
    });
  });

  it("can be announced early, but registration cannot open before the fee and code exist", () => {
    const announced = { ...event, ...NEXORA_ANNOUNCEMENT } as unknown as ClubEvent;
    expect(checkEventDraft(toEventDraft(announced), true)).toEqual({});
    expect(getRegistrationState(announced)).toBe("not_open");
    expect(getRegistrationState({ ...announced, registration_status: "open" })).toBe("not_open");
    const ready = { ...announced, payment_amount: 100, payment_qr: "/api/media/x" };
    expect(getRegistrationState(ready)).toBe("closed");
    expect(getRegistrationState({ ...ready, registration_status: "open" })).toBe("open");
  });
});

describe("team submission rules", () => {
  it("accepts four and five members and tidies the input", () => {
    for (const size of [4, 5]) expect(errorsOf(team(size))).toEqual({});
    const data = teamRegistrationSchema(rules, true).parse(team(4));
    expect(data.team_name).toBe("Torque Titans");
    expect(data.members[0].roll_number).toBe("26PA5A1210");
    expect(paymentReferenceKey(data.payment_reference)).toBe("412356789012");
  });

  it("treats every way of writing a mobile number as the same ten digits", () => {
    for (const written of ["9848012345", "+91 98480 12345", "919848012345", "098480-12345", "(98480) 12345"]) {
      expect(normalizePhone(written), written).toBe("9848012345");
    }
    // A number that itself starts with 91 stays whole
    expect(normalizePhone("9198480123")).toBe("9198480123");
    // Teams saved, or events set up, before numbers were collected still work
    const older = teamRules({ ...event, team_member_fields: ["roll_number", "year_of_study", "branch"] } as ClubEvent)!;
    const members = team(4).members.map((m) => ({ ...m, phone: undefined }));
    expect(teamRegistrationSchema(older, true).safeParse({ ...team(4), members }).success).toBe(true);
  });

  it("refuses three and six members", () => {
    for (const size of [0, 3, 6]) {
      expect(errorsOf(team(size)).members).toBe("A team needs 4 to 5 members.");
    }
  });

  it("points at each missing or repeated detail", () => {
    const input = team(4);
    input.members[1] = { full_name: " ", phone: "", roll_number: "", year_of_study: "", branch: "Magic" };
    input.members[3].roll_number = " 26PA5A1210 ";
    expect(Object.keys(errorsOf(input)).sort()).toEqual([
      "members.1.branch",
      "members.1.full_name",
      "members.1.phone",
      "members.1.roll_number",
      "members.1.year_of_study",
      "members.3.roll_number",
    ]);
  });

  it("requires a plausible reference and a screenshot only when there is a fee", () => {
    for (const payment_reference of ["", "   ", "123", "<script>", "a".repeat(60)]) {
      expect(errorsOf(team(4, { payment_reference })).payment_reference, payment_reference).toBeTruthy();
    }
    expect(errorsOf(team(4, { payment_proof_id: "" })).payment_proof_id).toBeTruthy();
    expect(errorsOf(team(4, { payment_reference: "", payment_proof_id: "" }), false)).toEqual({});
  });
});

describe("event settings", () => {
  it("refuses impossible team and payment settings", () => {
    expect(eventRuleErrors({ team_enabled: true, team_min_size: 5, team_max_size: 4 })).toHaveProperty("team_max_size");
    expect(eventRuleErrors({ payment_enabled: true, team_enabled: false })).toHaveProperty("payment_enabled");
  });

  it("never copies the fee, QR code or WhatsApp group to a duplicated event", () => {
    const copy = duplicateEventDraft({ ...event, payment_amount: 100, payment_qr: "/api/media/x", whatsapp_url: "https://chat.whatsapp.com/x" });
    expect([copy.payment_enabled, copy.payment_amount, copy.payment_qr, copy.whatsapp_url]).toEqual([false, null, "", ""]);
    expect([copy.team_enabled, copy.team_min_size, copy.team_max_size]).toEqual([true, 4, 5]);
  });
});

it("sums up registration and payment in one status", () => {
  const payment = (status: "pending" | "verified" | "rejected") => ({ status }) as never;
  expect(overallStatus({ status: "pending", payment: payment("pending") }).label).toBe("Payment pending verification");
  expect(overallStatus({ status: "pending", payment: payment("rejected") }).label).toBe("Payment rejected");
  expect(overallStatus({ status: "confirmed", payment: payment("verified") }).label).toBe("Confirmed");
  expect(overallStatus({ status: "cancelled", payment: payment("verified") }).label).toBe("Cancelled");
});
