import type { z } from "zod";

type Issue = Pick<z.core.$ZodIssue, "message" | "path" | "code"> & {
  origin?: string;
  minimum?: number | bigint;
  maximum?: number | bigint;
};

const FIELD_LABELS: Record<string, string> = {
  slug: "Web address",
  cover_image: "Cover photo",
  event_date_label: "Date",
  starts_at: "Start time",
  ends_at: "End time",
  meeting_url: "Meeting link",
  avatar_url: "Photo",
  media_url: "Photo",
  url: "Link",
  link_url: "Link",
  photo_url: "Photo",
  seo_title: "Search title",
  seo_description: "Search description",
  publish_at: "Publish time",
  excerpt: "Short introduction",
  content: "Article",
};

function fieldLabel(path: ReadonlyArray<PropertyKey>): string {
  const names = path.filter((p): p is string => typeof p === "string");
  const key = names[names.length - 1] ?? "This field";
  const words = FIELD_LABELS[key] ?? key.replace(/_/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Turns a validation issue into a sentence an organiser can act on. */
export function describeIssue(issue: Issue): string {
  const label = fieldLabel(issue.path);
  if (!/^(Too (small|big)|Invalid)/.test(issue.message)) return issue.message;
  if (issue.code === "too_small") {
    if (issue.origin !== "string") return `${label} must be at least ${issue.minimum}.`;
    return Number(issue.minimum) <= 2
      ? `${label} is required.`
      : `${label} needs at least ${issue.minimum} characters.`;
  }
  if (issue.code === "too_big") {
    if (issue.origin === "string") return `${label} can have up to ${issue.maximum} characters.`;
    if (issue.origin === "array") return `${label} can have up to ${issue.maximum} entries.`;
    return `${label} can be at most ${issue.maximum}.`;
  }
  if (issue.path.at(-1) === "slug") {
    return "Web address can only use lowercase letters, numbers and hyphens.";
  }
  return `${label} is missing or not valid.`;
}

/** One message per field, keyed by its path ("speakers.0.name"). */
export function fieldErrorsFrom(issues: readonly Issue[]): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) errors[issue.path.join(".") || "form"] ??= describeIssue(issue);
  return errors;
}
