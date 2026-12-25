import { beforeAll, describe, expect, it } from "vitest";
import { SignJWT } from "jose";
import {
  isAllowedVishnuEmail,
  signMemberJwt,
  verifyMemberJwt,
} from "@/lib/auth/member-jwt";
import {
  CLUB_SECTIONS_READY,
  getVisiblePrimaryNav,
} from "@/lib/data/launch-mode";
import { formatCsvCell, sanitizeCsvValue } from "@/lib/utilities/csv";
import { checkRateLimit } from "@/lib/utilities/rate-limit";
import {
  adminComponentSchema,
  adminRoleCreateSchema,
  contactMessageSchema,
  eventCustomFieldSchema,
  eventRegistrationSchema,
  membershipApplicationSchema,
  profileUpdateSchema,
} from "@/lib/validations/schemas";

describe("Authentication domain & identity-only JWT security", () => {
  beforeAll(() => {
    process.env.JWT_SECRET = "vitest-unit-secret-at-least-32-chars-long";
  });

  it("allows only strict @vishnu.edu.in emails and rejects all others", () => {
    expect(isAllowedVishnuEmail("26pa5a1212@vishnu.edu.in")).toBe(true);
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

  it("signs identity-only HS256 JWTs and ignores any role claim forged inside JWT", async () => {
    const token = await signMemberJwt({
      id: "user-123",
      email: "26pa5a1212@vishnu.edu.in",
      name: "Super Admin",
      picture: null,
    });

    const verified = await verifyMemberJwt(token);
    expect(verified).toEqual({
      id: "user-123",
      email: "26pa5a1212@vishnu.edu.in",
      name: "Super Admin",
      picture: null,
    });
    expect("role" in (verified as unknown as Record<string, unknown>)).toBe(false);

    // Even if an attacker injects role:"super_admin" into a signed token, verifyMemberJwt never returns role
    const withRoleClaim = await new SignJWT({
      email: "student@vishnu.edu.in",
      name: "Student",
      role: "super_admin",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("555")
      .setIssuer("buildclub-vit")
      .setAudience("buildclub-members")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(process.env.JWT_SECRET));

    const parsed = await verifyMemberJwt(withRoleClaim);
    expect(parsed).toEqual({
      id: "555",
      email: "student@vishnu.edu.in",
      name: "Student",
      picture: null,
    });
    expect("role" in (parsed as unknown as Record<string, unknown>)).toBe(false);
  });

  it("rejects tampered JWT signatures and non-vishnu emails", async () => {
    const token = await signMemberJwt({
      id: "user-123",
      email: "23pa1a0501@vishnu.edu.in",
      name: "Aarav Sharma",
      picture: null,
    });

    const parts = token.split(".");
    const tampered = `${parts[0]}.${parts[1]}.tamperedsignature000`;
    expect(await verifyMemberJwt(tampered)).toBeNull();

    const forged = await new SignJWT({
      email: "attacker@gmail.com",
      name: "Attacker",
    })
      .setProtectedHeader({ alg: "HS256" })
      .setSubject("999")
      .setIssuer("buildclub-vit")
      .setAudience("buildclub-members")
      .setExpirationTime("1h")
      .sign(new TextEncoder().encode(process.env.JWT_SECRET));

    expect(await verifyMemberJwt(forged)).toBeNull();
  });
});

describe("CSV spreadsheet formula injection sanitization", () => {
  it("neutralizes leading tabs, CR/LF, and formula prefixes including leading spaces", () => {
    expect(sanitizeCsvValue("=CMD('calc')")).toBe("'=CMD('calc')");
    expect(sanitizeCsvValue("+1234")).toBe("'+1234");
    expect(sanitizeCsvValue("-1234")).toBe("'-1234");
    expect(sanitizeCsvValue("@SUM(A1:A2)")).toBe("'@SUM(A1:A2)");
    expect(sanitizeCsvValue("   =1+1")).toBe("'   =1+1");
    expect(sanitizeCsvValue("\tplain")).toBe("'\tplain");
    expect(sanitizeCsvValue("\nplain")).toBe("'\nplain");
    expect(sanitizeCsvValue("\rplain")).toBe("'\rplain");
    expect(sanitizeCsvValue(" \t@EVIL")).toBe("' \t@EVIL");

    expect(formatCsvCell('Alice "A1"')).toBe('"Alice ""A1"""');
    expect(formatCsvCell("\t=HYPERLINK(\"https://evil\")")).toBe(
      '"\'\t=HYPERLINK(""https://evil"")"'
    );
    expect(sanitizeCsvValue("Normal Student Name")).toBe("Normal Student Name");
    expect(sanitizeCsvValue(null)).toBe("");
  });
});

describe("Navigation, Schemas & Rate limiter", () => {
  it("shows Home, About, Events, Team, and Gallery while unready sections stay flagged false", () => {
    expect(CLUB_SECTIONS_READY.activities).toBe(false);
    expect(CLUB_SECTIONS_READY.events).toBe(false);
    expect(CLUB_SECTIONS_READY.team).toBe(false);
    expect(CLUB_SECTIONS_READY.gallery).toBe(false);

    const labels = getVisiblePrimaryNav().map((item) => item.label);
    expect(labels).toEqual(["Home", "About", "Events", "Team", "Gallery"]);
  });

  it("enforces @vishnu.edu.in on admin role creation and validates form schemas", () => {
    expect(
      adminRoleCreateSchema.safeParse({
        email: "26PA5A1212@VISHNU.EDU.IN",
        full_name: "Lead",
        role: "super_admin",
      }).success
    ).toBe(true);

    expect(
      adminRoleCreateSchema.safeParse({
        email: "external@gmail.com",
        full_name: "External",
        role: "admin",
      }).success
    ).toBe(false);

    expect(
      membershipApplicationSchema.safeParse({
        full_name: "Priya Rao",
        email: "23pa1a0502@vishnu.edu.in",
        roll_number: "23PA1A0502",
        branch: "CSE",
        year_of_study: "2nd Year",
        primary_track: "Hardware & Robotics",
        skills_or_tools: "KiCad, Soldering",
        why_join: "I want to build autonomous rovers and learn PCB design.",
        portfolio_url: "https://github.com/priya",
      }).success
    ).toBe(true);

    expect(
      contactMessageSchema.safeParse({
        name: "Kiran",
        email: "kiran@vishnu.edu.in",
        subject: "Workshop inquiry",
        topic: "General",
        message: "Hello! When is the next soldering session in the lab?",
      }).success
    ).toBe(true);

    expect(
      eventRegistrationSchema.safeParse({
        event_id: "",
        full_name: "A",
        email: "bad",
        roll_number: "1",
        branch: "ECE",
        year_of_study: "1st Year",
      }).success
    ).toBe(false);

    expect(
      profileUpdateSchema.safeParse({
        nickname: "RoboBuilder",
        linkedinUrl: "https://www.linkedin.com/in/robo-builder",
        rollNumber: "23PA1A0501",
        branch: "CSE",
        yearOfStudy: "3rd Year",
      }).success
    ).toBe(true);

    expect(
      profileUpdateSchema.safeParse({
        linkedinUrl: "https://evil.example.com/in/phish",
      }).success
    ).toBe(false);

    expect(
      eventCustomFieldSchema.safeParse({
        id: "tshirt_size",
        label: "T-Shirt Size",
        type: "select",
        required: true,
        options: ["S", "M", "L"],
      }).success
    ).toBe(true);

    expect(
      adminComponentSchema.safeParse({
        name: "Welcome Notice",
        component_type: "banner",
        target_page: "home",
        target_slot: "top",
        display_order: 1,
        is_visible: true,
        eyebrow: "NOTICE",
        title: "Open Lab Hours",
        cta_href: "/events",
      }).success
    ).toBe(true);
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
