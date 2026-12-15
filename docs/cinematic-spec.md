# BUILD CLUB — "THE FORGE FILM" Cinematic Specification

**Project:** BUILD CLUB — Atelier // Vishnu Institute of Technology, Bhimavaram  
**Direction:** *"THE FORGE FILM"* — Low-key industrial cinematography, 35mm anamorphic atmosphere, interactive 3D engineering scenes, and scroll-driven storytelling.

---

## 1. Repository Audit (Keep / Refactor / Replace)

### Keep (Preserve Functional Backbone & Data)
- `src/app/api/**` (`/api/registrations`, `/api/memberships`, `/api/contact`, `/api/admin/*`) — full Zod validation, rate limiting, duplicate detection, CSV export, demo & Supabase dual persistence.
- `src/lib/data/*` (`repository.ts`, `demo-store.ts`, `admin-mutations.ts`, `seed-data.ts`), `src/lib/auth/*`, `src/lib/supabase/*`, `src/lib/validations/*`, `supabase/migrations/*`.
- All routes: `/`, `/about`, `/activities`, `/events`, `/events/[slug]`, `/projects`, `/projects/[slug]`, `/team`, `/gallery`, `/journal`, `/journal/[slug]`, `/announcements`, `/join`, `/contact`, `/admin/*`.
- Official college emblem: `public/images/vishnu.png` (`451×451` PNG), preserved without distortion.

### Refactor (Elevate with Cinematic Language & Motion)
- `src/styles/globals.css` & `src/app/layout.tsx`: upgrade to `#0B0F0E` / `#121817` low-key charcoal-teal grounds, `#E0652F` / `#FF8A4C` forged-copper rim accents, `#C6F24E` acid-lime HUD highlights, `#F4F1EA` bone-white display ink, condensed ultra-bold display scale, 35mm grain, HUD corner brackets, and glass-metal surfaces.
- `SiteHeader.tsx` & `SiteFooter.tsx`: add `REDUCE EFFECTS` accessibility toggle, global `SOUND` toggle (muted by default), film-strip timecode progress rail, and preserve `HOME, ABOUT, ACTIVITIES, EVENTS, PROJECTS, TEAM, GALLERY, JOURNAL, CONTACT, JOIN US` + `VIT-B` (`vishnu.png`) badge.
- Public & Admin pages: refactor every route into a numbered cinematic scene (`SCENE 01`–`SCENE 10`) with title cards, depth parallax, mask reveals, and shared transitions.

### Replace / Upgrade
- `BuildEngineCanvas.tsx` & `BuildEngineHero.tsx`: upgrade with true procedural PBR texture maps (brushed copper, scratched anodized black, carbon weave, grime mask), selective `EffectComposer` post-processing (`Bloom`, `DepthOfField`, `Vignette`, `Noise`, `ChromaticAberration`, `ToneMapping`), volumetric spotlight cones, wet-floor specular reflections, scroll-driven `dolly → orbit → EXPLODE → rack-focus → reassemble` choreography, plus `PerformanceMonitor` adaptive degradation.
- `src/app/team/page.tsx`: replace static grid with **"THE CAST"** — 3D R3F spotlight orbit carousel on desktop, swipeable 3D-tilt stack on mobile, semantic accessible DOM list underneath.
- `public/images/*`: generate unified-grade WebP stills + blurred placeholders (`src/lib/data/blur-placeholders.ts`) via AI image generation + `sharp`.

---

## 2. Design Tokens ("THE FORGE FILM")

| Token | Value | Usage |
| --- | --- | --- |
| `--film-obsidian` | `#0B0F0E` | Primary low-key cinema canvas |
| `--film-charcoal` | `#121817` | Glass-metal panels & workshop floor |
| `--film-teal-shadow` | `#172221` | Ambient rim & shadow tint |
| `--film-gunmetal` | `#2A3432` | 1px machined borders & HUD brackets |
| `--film-copper` | `#E0652F` | Primary forged copper action & rim light |
| `--film-copper-hot` | `#FF8A4C` | Anamorphic flare & molten peak |
| `--film-lime` | `#C6F24E` | Active telemetry, LEDs, HUD status |
| `--film-bone` | `#F4F1EA` | Primary headlines & readable ink |
| `--film-titanium` | `#B7C0BA` | Secondary body & technical specs |

### Typography & Motion Rules
- **Display:** `Space Grotesk` (ultra-bold 700, tight `-0.04em` tracking, up to `clamp(3.2rem, 8.5vw, 10rem)` hero scale).
- **Body:** `Manrope` (15px–18px, `1.6` line-height).
- **HUD / Telemetry:** `IBM Plex Mono` (`tabular-nums`, uppercase tracking `0.12em`).
- **Primary Easing:** `cubic-bezier(0.16, 1, 0.3, 1)` (heavy camera dolly & rack-focus feel; never bouncy).

---

## 3. Scene Inventory

| Scene | Route | Title | Signature Mechanics |
| --- | --- | --- | --- |
| `SC-01` | `/` | THE BUILD ENGINE | Boot preloader, 3D PBR Build Engine + Hammer Strike + EffectComposer, scroll explode/rack-focus, HUD counters |
| `SC-02` | `/team` | THE CAST | 3D R3F spotlight orbit ring, giant parallax typography, casting-call entrance, mobile tilt deck |
| `SC-03` | `/activities` | THE WORKSHOP REEL | Pinned horizontal 6-track film reel, Ken Burns stills, animated engagement bars |
| `SC-04` | `/projects` | BUILD ARCHIVE | Movie-poster 3D tilt cards with specular glare, shared-element detail credits |
| `SC-05` | `/events` | CINEMA SCHEDULE | Perforated ticket cards, live countdowns, hover glint, validated seat registration |
| `SC-06` | `/about` | DIRECTOR'S NOTES | Pinned film-credit scroll chapters, WebGL/canvas ambient workshop behind glass, build cycle |
| `SC-07` | `/gallery` | CONTACT SHEET | Editorial contact-sheet masonry, letterbox film-frame lightbox with DoF backdrop blur |
| `SC-08` | `/journal` | THE LOGBOOK | Drop caps, film-strip reading progress, parallax imagery, pull quotes |
| `SC-09` | `/contact` & `/join` | PORTAL ENTRY | Workshop portal transition, terminal glass forms, spark + "SIGNAL RECEIVED" celebration |
| `SC-10` | `/admin/*` | CONTROL CONSOLE | Consistent dark glass-metal admin workspace preserving full CRUD & CSV export |

---

## 4. Implemented Asset List (see `docs/asset-manifest.md`)

- `hero-workshop.webp` (dark workshop backdrop)
- `activity-clinics.webp`, `activity-cycles.webp`, `activity-challenges.webp`, `activity-openlab.webp`, `activity-collab.webp`, `activity-demos.webp`
- `macro-soldering.webp`, `macro-esp32.webp`, `macro-hardware.webp`, `macro-lora-mesh.webp`
- `poster-kinetic-rig.webp`, `poster-workbench-ledger.webp`, `project-rover.webp`, `project-mesh.webp`, `project-kinetic.webp`
- `campus-studio.webp`, `event-hackathon.webp`, `journal-hardware.webp`
- `og-forge-film.webp`, `public/favicon.svg`, `src/app/icon.tsx`, `public/images/vishnu.png`
- Blur placeholders generated in `src/lib/data/blur-placeholders.ts`
- Procedural 3D PBR maps in `src/lib/3d/procedural-textures.ts`
