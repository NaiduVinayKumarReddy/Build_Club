# BUGS AND ISSUES LOG

| ID | Title | Severity | Status | Evidence / Resolution |
|---|---|---|---|---|
| BUG-001 | Fixed `<header>` intercepted pointer clicks on `?auth_error=` notice dismiss button | High | Fixed & Verified | Moved notice banner outside `<header>` flow to `fixed top-16 lg:top-[72px] z-40` in `SiteHeader.tsx`. Verified via `E2E-01`. |
| BUG-002 | Low color contrast on `/about` Light theme cards (`opacity-70` and `text-accent` small labels) | High | Fixed & Verified | Caught by `axe-core` (6 nodes). Removed `opacity-70` on timeline cards and switched small labels to `text-accent-text`. `axe-violations.json` now `[]`. |
| BUG-003 | Hero LCP image emitted `loading="lazy"` (`lcp-lazy-loaded`) & Three.js blocked initial main thread (`TBT 1,040ms` mobile) | High | Fixed & Verified | Added `priority: true` + `loading="eager"`, deferred secondary WebGL shader until idle/hover, pre-baked canvas sprites. Desktop TBT `0ms`, Mobile TBT `40ms`. |
| BUG-004 | Skip link `#main-content` target missing on `<main>` elements | Medium | Fixed & Verified | Caught by Lighthouse (`Accessibility: 98`). Added `id="main-content" tabIndex={-1}` on all `<main>` elements -> Accessibility `100`. |
| BUG-005 | `/login` intermediate route still linked by header/drawer instead of direct Google OAuth trigger | Low | Fixed & Verified | Removed `/login` page; `Login` CTAs now link straight to `/api/auth/google`. |
| BUG-006 | Excessive vertical spacing and technical jargon across pre-launch sections | Low | Fixed & Verified | Reduced banner/section/footer vertical padding and rewrote user-facing text in plain, clear English. |
