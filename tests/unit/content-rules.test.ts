import { describe, expect, it } from "vitest";
import { can, filterSnapshotForRole } from "@/lib/auth/permissions";
import { getVisiblePrimaryNav, isNavHrefVisible } from "@/lib/data/launch-mode";
import type { ClubEvent } from "@/lib/types/domain";
import { sortEventsForDisplay, withCurrentLifecycle } from "@/lib/utilities/event-time";
import { isCrossOriginRequest, sanitizeNextPath } from "@/lib/utilities/request-guard";
import { adminEventSchema, adminProjectSchema, adminTeamSchema } from "@/lib/validations/schemas";

const event = (over: Partial<ClubEvent>) =>
  ({ status: "upcoming", featured: false, created_at: "2026-01-01", ...over }) as ClubEvent;

describe("permissions", () => {
  it("separates content editors, inbox moderators and administrators", () => {
    expect(can("editor", "events", "update")).toBe(true);
    expect(can("editor", "events", "delete")).toBe(false);
    expect(can("editor", "members", "read")).toBe(false);
    expect(can("editor", "settings", "update")).toBe(false);
    expect(can("moderator", "messages", "update")).toBe(true);
    expect(can("moderator", "team", "update")).toBe(false);
    expect(can("admin", "events", "delete")).toBe(true);
    expect(can("admin", "adminRoles", "create")).toBe(false);
    expect(can("super_admin", "adminRoles", "delete")).toBe(true);
  });

  it("removes collections a role may not read", () => {
    const snapshot = { events: [1], members: [1], messages: [1], settings: { a: 1 } };
    expect(filterSnapshotForRole(snapshot, "editor")).toEqual({
      events: [1],
      members: [],
      messages: [],
      settings: { a: 1 },
    });
  });
});

describe("request guards", () => {
  it("keeps same-site paths and rejects every off-site form", () => {
    expect(sanitizeNextPath("/events/demo?tab=1#register")).toBe("/events/demo?tab=1#register");
    for (const bad of [
      "//evil.com",
      "/\\evil.com",
      "/\\/evil.com",
      "/\t/evil.com",
      "https://evil.com",
      "javascript:alert(1)",
      "",
      null,
      undefined,
    ]) {
      expect(sanitizeNextPath(bad)).toBe("/");
    }
  });

  it("detects cross-origin browser requests", () => {
    const headers = (origin?: string) =>
      new Headers({ host: "club.example", ...(origin ? { origin } : {}) });
    expect(isCrossOriginRequest(headers())).toBe(false);
    expect(isCrossOriginRequest(headers("https://club.example"))).toBe(false);
    expect(isCrossOriginRequest(headers("https://evil.example"))).toBe(true);
    expect(isCrossOriginRequest(headers("null"))).toBe(true);
  });
});

describe("event lifecycle", () => {
  const now = Date.parse("2026-06-10T12:00:00Z");
  const status = (over: Partial<ClubEvent>) => withCurrentLifecycle(event(over), now).status;

  it("derives the status from dates and leaves undated events alone", () => {
    expect(status({ starts_at: "2026-06-11T12:00:00Z" })).toBe("upcoming");
    expect(status({ starts_at: "2026-06-10T11:00:00Z" })).toBe("ongoing");
    expect(status({ starts_at: "2026-06-10T01:00:00Z" })).toBe("past");
    expect(status({ starts_at: "2026-06-01T01:00:00Z", ends_at: "2026-06-20T01:00:00Z" })).toBe(
      "ongoing"
    );
    expect(status({ starts_at: null, status: "ongoing" })).toBe("ongoing");
  });

  it("orders upcoming soonest first and past most recent first", () => {
    const order = sortEventsForDisplay([
      event({ id: "old", status: "past", starts_at: "2026-01-01T00:00:00Z" }),
      event({ id: "later", starts_at: "2026-08-01T00:00:00Z" }),
      event({ id: "recent", status: "past", starts_at: "2026-05-01T00:00:00Z" }),
      event({ id: "soon", starts_at: "2026-07-01T00:00:00Z" }),
    ]).map((e) => e.id);
    expect(order).toEqual(["soon", "later", "recent", "old"]);
  });
});

describe("navigation follows CMS section switches", () => {
  it("adds and removes links", () => {
    expect(isNavHrefVisible("/projects", { projects: true })).toBe(true);
    expect(isNavHrefVisible("/projects", { projects: false })).toBe(false);
    expect(isNavHrefVisible("/journal")).toBe(false);
    expect(getVisiblePrimaryNav({ projects: true }).map((i) => i.href)).toContain("/projects");
  });
});

describe("link and image validation", () => {
  it("rejects script URLs and accepts web links", () => {
    const team = adminTeamSchema.partial();
    const project = adminProjectSchema.partial();
    expect(team.safeParse({ website_url: "javascript:alert(1)" }).success).toBe(false);
    expect(team.safeParse({ avatar_url: "//evil.com/x.png" }).success).toBe(false);
    expect(project.safeParse({ demo_url: "data:text/html,x" }).success).toBe(false);
    expect(project.safeParse({ demo_url: "https://example.com" }).success).toBe(true);
    expect(adminEventSchema.partial().safeParse({ starts_at: "soon" }).success).toBe(false);
  });
});
