/** Accepts only same-site absolute paths; `/\evil.com` and `//evil.com` resolve off-site. */
export function sanitizeNextPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || /[\\\u0000-\u001f]/.test(raw)) return "/";
  try {
    const base = "http://internal.invalid";
    const url = new URL(raw, base);
    return url.origin === base ? `${url.pathname}${url.search}${url.hash}` : "/";
  } catch {
    return "/";
  }
}

/** Rejects browser requests sent from another origin (defence in depth beside SameSite cookies). */
export function isCrossOriginRequest(headers: Headers): boolean {
  const origin = headers.get("origin");
  if (!origin) return false;
  // A proxy may rewrite Host, so accept any name this site is known by. A page on another
  // origin controls none of these values.
  const known = [
    headers.get("host"),
    headers.get("x-forwarded-host"),
    process.env.NEXT_PUBLIC_SITE_URL && URL.canParse(process.env.NEXT_PUBLIC_SITE_URL)
      ? new URL(process.env.NEXT_PUBLIC_SITE_URL).host
      : null,
  ];
  return !URL.canParse(origin) || !known.includes(new URL(origin).host);
}
