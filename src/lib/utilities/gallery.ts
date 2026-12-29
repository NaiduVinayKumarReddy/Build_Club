import type { GalleryItem } from "@/lib/types/domain";

/** Offered as starting points. The club can type any other category. */
const DEFAULT_CATEGORIES = ["Studio Life", "Hackathons", "Hardware Builds", "Workshops"];

/** Uses the spelling already in use, so "robot wars" does not sit next to "Robot Wars". */
export function matchExisting(value: string, existing: string[]): string {
  const clean = value.trim().replace(/\s+/g, " ");
  return existing.find((name) => name.toLowerCase() === clean.toLowerCase()) ?? clean;
}

function unique(names: string[]): string[] {
  return names.reduce<string[]>((kept, name) => {
    const match = matchExisting(name, kept);
    return !match || kept.includes(match) ? kept : [...kept, match];
  }, []);
}

/** Categories that hold photos: the usual ones first, then the club's own from A to Z. */
export function galleryCategories(items: Array<Pick<GalleryItem, "category">>): string[] {
  const used = unique(items.map((item) => item.category));
  const own = used.filter((name) => !DEFAULT_CATEGORIES.includes(name));
  return [
    ...DEFAULT_CATEGORIES.filter((name) => used.includes(name)),
    ...own.sort((a, b) => a.localeCompare(b)),
  ];
}

export function categorySuggestions(items: Array<Pick<GalleryItem, "category">>): string[] {
  return unique([...DEFAULT_CATEGORIES, ...galleryCategories(items)]);
}

/** Event names on photos, in the order given (newest photo first). */
export function galleryEvents(items: Array<Pick<GalleryItem, "event_name">>): string[] {
  return unique(items.map((item) => item.event_name ?? ""));
}
