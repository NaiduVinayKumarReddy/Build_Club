# SEO & DISCOVERABILITY REPORT

- **Lighthouse SEO Score (Desktop & Mobile):** **100 / 100**
- **Canonical / Metadata Verification (`src/app/layout.tsx`, page metadata exports):**
  - Root `metadataBase`, `title` template (`%s | BUILD CLUB — VIT Bhimavaram`), meta `description`, Open Graph tags, Twitter cards, SVG favicon + 32px PNG + 180px Apple Touch icon, and web manifest verified cleanly.
- **Added During Audit:**
  - `src/app/robots.ts` -> serves `/robots.txt` allowing public pages while disallowing `/admin/` and `/api/`.
  - `src/app/sitemap.ts` -> serves `/sitemap.xml` listing public indexable routes (`/`, `/about`, `/events`, `/team`, `/gallery`, `/join`, `/contact`) while excluding `/admin` and `/api`.
  - `src/app/admin/layout.tsx` -> enforces `<meta name="robots" content="noindex, nofollow">` on all `/admin/**` routes (verified in Playwright `E2E-02` at `/admin/login`).
- **Heading & Asset Hygiene:**
  - Every public route exposes one immediate visible `<h1>` at arrival (`opacity: 1`) and meaningful `alt` attributes on non-decorative photography.
