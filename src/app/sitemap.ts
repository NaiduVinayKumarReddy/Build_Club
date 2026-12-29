import type { MetadataRoute } from "next";
import { PRIMARY_NAV_ITEMS, isNavItemVisible } from "@/lib/data/launch-mode";
import {
  getClubSettings,
  getPublishedEvents,
  getPublishedJournal,
  getPublishedProjects,
  resolveSectionVisibility,
} from "@/lib/data/repository";
import { siteUrl } from "@/lib/utilities/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = siteUrl();
  const sections = resolveSectionVisibility(await getClubSettings());
  const [events, projects, journal] = await Promise.all([
    sections.events ? getPublishedEvents() : [],
    sections.projects ? getPublishedProjects() : [],
    sections.journal ? getPublishedJournal() : [],
  ]);

  const pages = [
    ...PRIMARY_NAV_ITEMS.filter((item) => isNavItemVisible(item, sections)).map((i) => i.href),
    "/join",
    "/contact",
  ].map((route) => ({
    url: `${baseUrl}${route === "/" ? "" : route}`,
    changeFrequency: "weekly" as const,
    priority: route === "/" ? 1 : 0.7,
  }));

  const details = [
    ...events.map((e) => ({ path: `/events/${e.slug}`, date: e.updated_at })),
    ...projects.map((p) => ({ path: `/projects/${p.slug}`, date: p.updated_at })),
    ...journal.map((j) => ({ path: `/journal/${j.slug}`, date: j.published_at })),
  ].map((d) => ({ url: `${baseUrl}${d.path}`, lastModified: d.date ?? undefined, priority: 0.6 }));

  return [...pages, ...details];
}
