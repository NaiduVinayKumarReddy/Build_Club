# BUILD CLUB — Authentic Content & Placeholder Replacement Guide

Per project accuracy rules, no unverified institutional metrics, founding dates, faculty names, or private contacts were fabricated. All items below are clearly marked with `[Placeholder: ...]` in the codebase and seed data so the club team can update them from `/admin` or `supabase/seed/seed.sql` before launch:

1. **Club Founding Year & Metrics** (`src/app/page.tsx`):
   - `[YYYY]` / `[Placeholder: Founded]`
   - `[XX+]` / `[Placeholder: Builders]`
   - `[XX+]` / `[Placeholder: Prototypes]`
2. **Official Club Email & Social Channels** (`src/lib/data/seed-data.ts`, `src/components/footer/SiteFooter.tsx`, `src/app/contact/page.tsx`):
   - `[Placeholder: buildclub@vishnu.edu.in]`
   - `[Placeholder: Official GitHub / Instagram / LinkedIn links]`
3. **Team & Faculty Coordinator Profiles** (`src/lib/data/seed-data.ts` & `/admin/team`):
   - `[Placeholder: Faculty Coordinator Name]` & department
   - Student leads, executive committee, and working group member names, GitHub/LinkedIn URLs
4. **Events & Announcements Dates / Venues** (`src/lib/data/seed-data.ts` & `/admin/events`, `/admin/announcements`):
   - Exact upcoming event dates, room numbers, and weekly studio hours
5. **Projects & Contributors** (`src/lib/data/seed-data.ts` & `/admin/projects`):
   - Verified student contributor names, GitHub repository URLs, and live demo URLs
6. **Verified Campus Photography** (`public/images/` & `/admin/gallery`):
   - Replace `public/images/campus-studio.jpg` and sample gallery entries with real photographs from Vishnu Institute of Technology labs.
