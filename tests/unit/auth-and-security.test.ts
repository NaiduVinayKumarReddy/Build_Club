import { beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import {
  isAllowedVishnuEmail,
  signMemberJwt,
  verifyMemberJwt,
} from "@/lib/auth/member-jwt";
import { signDemoToken, verifyDemoToken } from "@/lib/auth/admin-session";
import {
  CLUB_SECTIONS_READY,
  getVisiblePrimaryNav,
} from "@/lib/data/launch-mode";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import {
  contactMessageSchema,
  eventRegistrationSchema,
  membershipApplicationSchema,
} from "@/lib/validations/schemas";

describe("Authentication domain & JWT security", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "vitest-unit-secret-at-least-32-chars-long";
  });

  it("allows only strict @vishnu.edu.in emails and rejects all others", () => {
    expect(isAllowedVishnuEmail("23pa1a0501@vishnu.edu.in")).toBe(true);
    expect(isAllowedVishnuEmail("  Student.Name@VISHNU.EDU.IN ")).toBe(true);
    expect(isAllowedVishnuEmail("user@vishnu.edu.in", "vishnu.edu.in")).toBe(true);

    expect(isAllowedVishnuEmail("user@gmail.com")).toBe(false);
    expect(isAllowedVishnuEmail("user@yahoo.com")).toBe(false);
    expect(isAllowedVishnuEmail("user@mail.vishnu.edu.in")).toBe(false);
    expect(isAllowedVishnuEmail("user@fakevishnu.edu.in")).toBe(false);
    expect(isAllowedVishnuEmail("@vishnu.edu.in")).toBe(false);
    expect(isAllowedVishnuEmail("plain-text")).toBe(false);
    expect(isAllowedVishnuEmail("user@vishnu.edu.in", "gmail.com")).toBe(false);
  });

  it("signs and verifies valid HS256 member JWTs", async () => {
    const token = await signMemberJwt({
      id: "user-123",
      email: "23pa1a0501@vishnu.edu.in",
      name: "Aarav Sharma",
      picture: null,
      role: "member",
    });

    const verified = await verifyMemberJwt(token);
    expect(verified).toEqual({
      id: "user-123",
      email: "23pa1a0501@vishnu.edu.in",
      name: "Aarav Sharma",
      picture: null,
      role: "member",
    });
  });

  it("rejects tampered JWT signatures and non-vishnu claims", async () => {
    const token = await signMemberJwt({
      id: "user-123",
      email: "23pa1a0501@vishnu.edu.in",
      name: "Aarav Sharma",
      picture: null,
      role: "member",
    });

    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.tamperedsignature000`;
    expect(await verifyMemberJwt(tampered)).toBeNull();

    // Even a validly signed token with a non-@vishnu.edu.in email must fail verifyMemberJwt
    const forged = await new SignJWT({
      email: "attacker@gmail.com",
      name: "Attacker",
      role: "admin",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("999")
      .setIssuer("buildclub-vit")
      .setAudience("buildclub-members")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(process.env.JWT_SECRET));

    expect(await verifyMemberJwt(forged)).toBeNull();
  });

  it("verifies HMAC admin demo tokens and rejects invalid tokens", () => {
    const token = signDemoToken("admin-demo@vishnu.edu.in");
    expect(verifyDemoToken(token)).toEqual({ email: "admin-demo@vishnu.edu.in" });
    expect(verifyDemoToken(`${token}x`)).toBeNull();
    expect(verifyDemoToken("malformed")).toBeNull();
  });
});

describe("Navigation & pre-launch flags", () => {
  it("shows Home, About, Events, Team, and Gallery while unready sections stay flagged false", () => {
    expect(CLUB_SECTIONS_READY.activities).toBe(false);
    expect(CLUB_SECTIONS_READY.events).toBe(false);
    expect(CLUB_SECTIONS_READY.team).toBe(false);
    expect(CLUB_SECTIONS_READY.gallery).toBe(false);

    const labels = getVisiblePrimaryNav().map((item) => item.label);
    expect(labels).toEqual(["Home", "About", "Events", "Team", "Gallery"]);
  });
});

describe("Validation schemas & rate limiter", () => {
  it("validates membership application fields properly", () => {
    const valid = membershipApplicationSchema.safeParse({
      full_name: "Priya Rao",
      email: "23pa1a0502@vishnu.edu.in",
      roll_number: "23PA1A0502",
      branch: "CSE",
      year_of_study: "2nd Year",
      primary_track: "Hardware & Robotics",
      skills_or_tools: "KiCad, Soldering",
      why_join: "I want to build autonomous rovers and learn PCB design.",
      portfolio_url: "https://github.com/priya",
    });
    expect(valid.success).toBe(true);

    const invalid = membershipApplicationSchema.safeParse({
      full_name: "A",
      email: "not-an-email",
      roll_number: "2",
      branch: "CSE",
      year_of_study: "2nd Year",
      primary_track: "Robots",
      skills_or_tools: "ab",
      why_join: "too short",
      portfolio_url: "ftp://invalid",
    });
    expect(invalid.success).toBe(false);
  });

  it("validates contact messages and event registrations", () => {
    const contactOk = contactMessageSchema.safeParse({
      name: "Kiran",
      email: "kiran@vishnu.edu.in",
      subject: "Workshop inquiry",
      topic: "General",
      message: "Hello! When is the next soldering session in the lab?",
    });
    expect(contactOk.success).toBe(true);

    const eventInvalid = eventRegistrationSchema.safeParse({
      event_id: "",
      full_name: "A",
      email: "bad",
      roll_number: "1",
      branch: "ECE",
      year_of_study: "1st Year",
    });
    expect(eventInvalid.success).toBe(false);
  });

  it("enforces sliding window rate limits", () => {
    const key = `vitest-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 10_000).allowed).toBe(true);
    const blocked = checkRateLimit(key, 2, 10_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});
