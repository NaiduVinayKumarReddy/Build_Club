# BUILD CLUB — Mobile Cinematic & Engineering Overhaul Plan

## 1. Repository Audit Summary
- **Stack:** Next.js `16.0.0` (App Router, Turbopack), React `19.0.0`, TypeScript `5.8.0`, Tailwind CSS v4 (`@theme inline` in `src/styles/globals.css`).
- **Motion & 3D:** `gsap` (`3.14.0`) + `lenis` (`1.3.30`), `motion` (`12.0.0`), `three` (`0.187.0`) / `@react-three/fiber` (`9.8.2`) / `drei` / `postprocessing`, `lucide-react`, `sharp` (`0.35.6`).
- **Brand Tokens (`src/styles/globals.css`, `src/app/layout.tsx`):**
  - Display: `Space Grotesk` (`--font-display`), Body: `Manrope` (`--font-sans`), Mono: `IBM Plex Mono` (`--font-mono`).
  - Palette: Obsidian `#0B0F0E`, Charcoal `#121817`, Teal Shadow `#172221`, Gunmetal `#2A3432`, Copper `#E0652F` / `#E8672A`, Copper Hot `#FF8A4C`, Lime `#C6F24E` / `#B6F23A`, Bone `#F4F1EA`, Titanium `#B7C0BA`.
- **Key Findings:**
  1. **Hero (`src/components/home/hero/RoboticsHero.tsx` & `bc-hero.css`):** Contains SVG neon-green trace lines (`#B6F23A`) and expanding green signal ring (`bc-hero-signal-ring`) plus neon dot overlays. On mobile (`< 640px`), the two CTAs stack full-width below the text, creating dead space and squeezing the visual.
  2. **Landing Page (`src/app/page.tsx`) & Global Spacing:** Sections need spacing normalization (`clamp(48px, 8vw, 96px)` / clean vertical rhythm) and richer mobile robotics/IoT scroll-driven storytelling (scroll data bus, telemetry HUD, blueprint clip-path wipes, mono text decryption, sensor readouts, circuit trace draws, control-panel mobile nav, and boot/shutdown footer).
  3. **Faculty Coordinators:** `data/team.json` and `src/lib/data/seed-data.ts` only list a single placeholder `"Faculty Coordinator"`. A dedicated `<FacultyCoordinators />` component and typed data module (`src/lib/data/faculty.ts`) are needed for **two** coordinators (IoT & Robotics) across desktop and mobile.
  4. **Mobile Team Page (`src/components/team/mobile/TeamCircuitSpineMobile.tsx`):** Currently renders `SCENE | GRID | LIST` tabs, a fixed bottom division pill bar, and 6 stacked vertical chapters. Needs replacement with a single unified 3D coverflow/stacked-deck showcase, slim top progress rail, card-flip skills/role inspection, scan-in telemetry HUD, DeviceOrientation/touch parallax sheen, workshop parallax backdrop, and a fixed HUD command-palette search overlay (no left text clipping, proper bottom padding above dev badge). Desktop `/team` (`TeamCastClient`, `TeamMeshSection`, `TeamSemanticList`) remains untouched apart from spacing cleanup and `<FacultyCoordinators />`.

## 2. 3D Team Showcase Technique & Justification
- **Choice:** CSS 3D Coverflow / Stacked-Deck (`perspective: 1000px`, `transform-style: preserve-3d`, `rotateY`, `translate3d`, `scale`, `opacity`, `filter: blur()` on off-center cards) orchestrated with **Motion (`motion/react`)** drag/spring inertia + lightweight touch/DeviceOrientation parallax.
- **Justification:** Zero WebGL bundle overhead on `/team` mobile (<150KB gz budget, instant LCP), guaranteed 60fps on mid-range Android via GPU-composited `transform`/`opacity`, native pointer drag + accessible Prev/Next buttons + keyboard navigation, and seamless flip-to-reveal back face for role/skills without blocking modals.

## 3. Files to Create or Modify

### New Data & Hooks
- `src/hooks/useMediaQuery.ts` — Hydration-safe `useSyncExternalStore` breakpoint hook (`useIsMobile`, `useIsDesktop`, custom queries).
- `src/lib/data/faculty.ts` — Typed data for the two Faculty Coordinators (IoT & Robotics), synced with existing `data/team.json` Faculty Coordinator metadata and editable placeholders.

### Assets (`public/images/...`, `src/lib/data/blur-placeholders.ts`)
- Generate & optimize WebP + AVIF responsive variants (hero 16:9 & 9:16, transparent parallax layers: robotic arm silhouette, dust/embers, PCB foreground blur; 4 section backdrops: IoT desk, robot servo, 3D printer/CNC, drone PCB; seamless dark PCB trace texture + film grain; faculty card holographic sheen overlay).

### Hero & Workshop Realism (`src/components/home/hero/`)
- `src/components/home/hero/WorkshopAtmosphereCanvas.tsx` — Single lightweight `<canvas>` layer (volumetric light shafts, DOF drifting dust motes, gravity-arcing solder sparks fading to embers, thin solder-smoke wisps, soft warm SMD LED glows, subtle lens flare), paused off-screen / hidden tab / `prefers-reduced-motion`, <16% mobile CPU.
- `src/components/home/hero/RoboticsHero.tsx` & `bc-hero.css` — Remove green ring/lines/dots, fit mobile hero into `100svh - header` with compact bottom CTA row (`ENTER THE WORKSHOP` primary + `BECOME A MEMBER` ghost/arrow) and safe-area padding, parallax Ken Burns hero layers.

### Whole Mobile Site Cinematic Experience
- `src/components/navigation/SiteHeader.tsx` — Animated hamburger-to-control-panel full-screen menu with staggered telemetry items and blurred workshop backdrop.
- `src/components/cinematic/MobileTelemetryHud.tsx` — Mobile-only (`<1024px`) thin scroll-progress "data bus" line + compact telemetry HUD (section ID + latency ticker).
- `src/components/home/MobileCinematicSections.tsx` & `src/components/home/home-motion.css` — Scroll-driven storytelling enhancements (blueprint clip-path wipes, mono text decrypt, scroll-drawn SVG circuit traces, sensor count-up readouts, robotics/IoT section backdrop layers, staggered 3D card tilt-in, magnetic touch ripples) gated cleanly so desktop stays crisp and spacing is normalized across both mobile and desktop.
- `src/components/footer/SiteFooter.tsx` — "System boot / shutdown" sign-off telemetry animation and normalized spacing.
- `src/app/page.tsx` — Normalize vertical section padding (`clamp(48px, 8vw, 96px)`), integrate robotics/IoT backdrops & mobile cinematic storytelling, eliminate dead space.

### Faculty Coordinators
- `src/components/team/FacultyCoordinators.tsx` — Renders IoT & Robotics coordinators: wide engineering dossier panels on desktop (animated scroll-in circuit-trace border, subtle hover parallax tilt) and stacked/rotatable 3D cards on mobile (swipe/auto-rotate toggle between IoT & Robotics).
- `src/app/team/page.tsx` — Place `<FacultyCoordinators />` above members on desktop & mobile while keeping desktop `TeamCastClient`, `TeamMeshSection`, and `TeamSemanticList` visually unchanged.

### Mobile Team 3D Scene
- `src/components/team/mobile/TeamMobileLoader.tsx` — Gate via hydration-safe `useMediaQuery`.
- `src/components/team/mobile/TeamScene3DMobile.tsx` & `bc-team-m.css` — Single unified 3D coverflow deck (all 50 members, no grid/list, no bottom division tab bar), slim top progress rail, division HUD badge on each card, 4s auto-advance (pause on touch, resume after 3s idle), inertia swipe/drag, tap to flip for skills/role, robotic scan-in reveal + corner brackets + DeviceOrientation/touch holographic sheen + mono telemetry (`ID`, `DIVISION`, `STATUS: ONLINE`), multi-layer workshop parallax backdrop, and HUD command-palette search overlay fixing left clipping & bottom padding above Next.js dev badge.

## 4. Verification Plan
1. Capture **BEFORE** screenshots on `/` and `/team` at `360, 390, 412, 768, 1024, 1440` px.
2. Execute implementation step-by-step, verifying each major step in browser across all 6 widths (`360, 390, 412, 768, 1024, 1440`).
3. Run `npm run typecheck`, `npm run lint`, `npm run build`, and Lighthouse mobile audit (target Performance >= 85, Accessibility >= 95), plus horizontal-overflow checks (`document.documentElement.scrollWidth <= window.innerWidth`).
4. Deliver **AFTER** screenshots and concise changelog.
