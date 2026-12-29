import { describe, expect, it } from "vitest";
import type { ClubEvent } from "@/lib/types/domain";
import {
  checkEventDraft,
  duplicateEventDraft,
  emptyEventDraft,
  toEventDraft,
  toEventPayload,
  uniqueSlug,
} from "@/lib/utilities/event-draft";
import {
  formatEventRange,
  fromIstInput,
  getRegistrationState,
  toIstInput,
} from "@/lib/utilities/event-time";

const stored = {
  id: "eve-1",
  slug: "robot-jam",
  title: "Robot jam",
  summary: "Build a robot in one evening.",
  description: "A hands-on evening for first-time builders.",
  category: "Hackathon",
  status: "past",
  registration_status: "closed",
  event_date_label: "March",
  starts_at: "2026-03-01T10:00:00.000Z",
  ends_at: null,
  venue: "Lab",
  eligibility: "Everyone",
  capacity: 30,
  registered_count: 12,
  cover_image: "/images/event-hackathon.webp",
  schedule: [],
  requirements: [],
  registration_url: null,
  featured: true,
  is_published: true,
  created_at: "2026-01-01",
  updated_at: "2026-01-01",
} as unknown as ClubEvent;

describe("event drafts", () => {
  it("opens an event saved before the newer fields existed without changing it", () => {
    const draft = toEventDraft(stored);
    expect(draft).toMatchObject({ title: "Robot jam", capacity: 30, gallery: [], mode: "in_person" });
    expect(draft).not.toHaveProperty("id");
    expect(checkEventDraft(draft, true)).toEqual({});
  });

  it("saves a half-finished draft but lists what publishing still needs", () => {
    const draft = { ...emptyEventDraft(), title: "Solder night", slug: "solder-night" };
    expect(checkEventDraft(draft, false)).toEqual({});
    const missing = checkEventDraft(draft, true);
    expect(Object.keys(missing).sort()).toEqual([
      "cover_image",
      "description",
      "starts_at",
      "summary",
      "venue",
    ]);
    expect(missing.cover_image).toBe("Choose an image.");
    expect(missing.summary).toBe("Summary needs at least 10 characters.");
  });

  it("drops rows nobody filled in and reports half-filled ones", () => {
    const draft = {
      ...toEventDraft(stored),
      requirements: ["Laptop", " "],
      partners: [{ name: "", kind: "Partner" as const, link_url: "" }],
      speakers: [
        { name: "", role: "", bio: "", photo_url: "", link_url: "" },
        { name: "", role: "Engineer", bio: "", photo_url: "", link_url: "javascript:alert(1)" },
      ],
    };
    const payload = toEventPayload(draft);
    expect(payload.requirements).toEqual(["Laptop"]);
    expect(payload.partners).toEqual([]);
    expect(payload.speakers).toHaveLength(1);
    const errors = checkEventDraft(draft, false);
    expect(errors["speakers.0.name"]).toBe("Name is required.");
    expect(errors["speakers.0.link_url"]).toContain("https://");
  });

  it("duplicates content but not the dates, photos or publication", () => {
    const copy = duplicateEventDraft({
      ...stored,
      gallery: [{ id: "p", url: "/x.webp", caption: "", alt: "" }],
      recap: "Went well",
    });
    expect(copy).toMatchObject({
      title: "Robot jam (copy)",
      slug: "robot-jam-copy",
      status: "upcoming",
      starts_at: null,
      gallery: [],
      recap: "",
      featured: false,
      is_published: false,
      summary: stored.summary,
    });
  });

  it("finds a free web address", () => {
    expect(uniqueSlug("jam", new Set())).toBe("jam");
    expect(uniqueSlug("jam", new Set(["jam", "jam-2"]))).toBe("jam-3");
  });
});

describe("registration state", () => {
  const now = Date.parse("2026-06-10T12:00:00Z");
  const state = (over: Partial<ClubEvent>) =>
    getRegistrationState(
      { ...stored, status: "upcoming", starts_at: null, registration_status: "open", ...over },
      now
    );

  it("follows the dates, the CMS status and the lifecycle", () => {
    expect(state({})).toBe("open");
    expect(state({ registration_enabled: false })).toBe("off");
    expect(state({ registration_opens_at: "2026-06-11T00:00:00Z" })).toBe("not_open");
    expect(state({ registration_closes_at: "2026-06-10T11:00:00Z" })).toBe("closed");
    expect(state({ registration_closes_at: "2026-06-11T12:00:00Z" })).toBe("closing_soon");
    expect(state({ registration_status: "full" })).toBe("full");
    expect(state({ status: "past" })).toBe("closed");
    expect(state({ starts_at: "2026-06-01T00:00:00Z" })).toBe("closed");
  });
});

describe("Indian Standard Time", () => {
  it("round-trips the editor value and writes readable ranges", () => {
    expect(fromIstInput("2026-06-12T16:00")).toBe("2026-06-12T10:30:00.000Z");
    expect(toIstInput("2026-06-12T10:30:00.000Z")).toBe("2026-06-12T16:00");
    expect(fromIstInput("")).toBeNull();
    const start = "2026-06-12T10:30:00.000Z";
    expect(formatEventRange(start, "2026-06-12T12:30:00.000Z")).toBe(
      "Fri, 12 Jun 2026, 4:00 pm to 6:00 pm"
    );
    expect(formatEventRange(start, "2026-06-14T12:30:00.000Z")).toBe("12 Jun to 14 Jun 2026");
  });
});
