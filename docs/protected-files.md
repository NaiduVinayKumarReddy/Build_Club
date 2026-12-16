# PROTECTED FILES — TEAM PAGE & CAROUSEL SCOPE LOCK

These files are **READ-ONLY** for the `team-mesh` update.
Do NOT edit, refactor, restyle, rename, move, or optimize any of these files.

## Team Carousel & Direct Dependencies
- `src/components/team/TeamCastClient.tsx` — Existing "The Cast" 3D spotlight carousel & mobile swipe card
- `src/components/cinematic/CinematicProvider.tsx` — Context/hooks (`useCinematic`, `reduceEffects`, `cursorMode`)
- `src/components/cinematic/TiltCard.tsx` — 3D tilt card component
- `src/components/motion/Reveal.tsx` — `Reveal`, `LineMaskReveal`, `ImageMaskReveal`
- `src/components/ui/Badge.tsx` — Badge component used inside carousel cards
- `src/lib/types/domain.ts` — Shared TypeScript domain models (`TeamMember`, etc.)
- `src/lib/utilities/cn.ts` — `cn` class utility

## Carousel Data & Shared Shell Dependencies
- `src/lib/data/repository.ts` — `getPublishedTeam()` and DB repository layer
- `src/lib/data/seed-data.ts` — Existing seed data (`SEED_TEAM`, etc.)
- `src/lib/data/demo-store.ts` — Local demo store
- `src/lib/supabase/config.ts` — Supabase config helper
- `src/lib/supabase/server.ts` — Supabase server client
- `src/components/navigation/SiteHeader.tsx` — Global header & mobile drawer
- `src/components/ui/Magnetic.tsx` — Magnetic wrapper used by header/footer
- `src/components/footer/SiteFooter.tsx` — Global footer
- `src/components/cinematic/CinematicImage.tsx` — Blur-placeholder image wrapper
- `src/lib/data/blur-placeholders.ts` — Existing blur data URLs
- `src/components/layout/PageBanner.tsx` — Page hero banner
- `src/components/ui/Button.tsx` — Shared button & `ButtonLink`
- `src/styles/globals.css` — Global styles, theme tokens, and CSS variables
- `src/app/layout.tsx` — Root layout

## Minimal Allowed Mount Edits Only
- `src/app/team/page.tsx` — Minimum wrapper/mount edit ONLY to hide the legacy stacked directory below the carousel and mount the new `TeamMeshSection` + semantic member list. Carousel markup and props remain unchanged.
- `src/components/cinematic/DeferredEffects.tsx` — Single cursor import/mount swap ONLY (`SensorNodeCursor`).
