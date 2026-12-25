# ACCESSIBILITY REPORT (WCAG 2.2 AA)

- **Automated Scanner:** `@axe-core/playwright` (`wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`, `wcag22aa`) across `/`, `/about`, `/events`, `/gallery`, `/join`, and `/contact` in both **Light** and **Dark** themes (`12` total full-page scans).
- **Lighthouse Accessibility Score:** **100 / 100** (both Desktop and Mobile).
- **Axe Violations Output (`axe-violations.json`):** `[]` (**0 violations**).

## Verified Accessibility Controls & Fixes
1. **Skip-to-Content Keyboard Landmark (`SiteHeader.tsx` + all `<main>` pages):** Added `id="main-content" tabIndex={-1}` on `<main>` across every route so keyboard `Tab` -> `Enter` moves focus straight past navigation.
2. **Color Contrast Fixes:** Resolved initial 6 Light-theme `color-contrast` violations on `/about` (`BuildCycleTimeline.tsx`, `about/page.tsx`) and aligned `/join` eyebrow tokens to high-contrast `text-accent-text` (`#A94016` on cream, `>= 4.5:1` AA). Dark error tokens use `#F87171` (`>= 5.94:1`).
3. **Keyboard & Focus Management:**
   - Verified `Home` and `End` keyboard scrolling works across Lenis-managed desktop viewports without hijacking text inputs.
   - Verified mobile navigation drawer supports `Escape` close, `aria-modal="true"`, `aria-expanded`, and focus visibility.
4. **Reduced Motion:** Verified `prefers-reduced-motion: reduce` skips preloader animation, keeps `<h1>` at `opacity: 1`, and disables hero animation loops cleanly.
