/**
 * Public address of the site, used in the sitemap, canonical links and share previews.
 * NEXT_PUBLIC_SITE_URL is fixed when the site is built. If the build did not have it, Azure still
 * tells the running server its own host name.
 */
export function siteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const host = process.env.WEBSITE_HOSTNAME?.trim();
  // A developer address that slipped into the build must not reach search engines
  const usable =
    configured && URL.canParse(configured) && !(host && new URL(configured).hostname === "localhost");
  if (usable) return configured.replace(/\/+$/, "");
  return host ? `https://${host}` : "http://localhost:3000";
}
