# Build Club — Asset Manifest (Dark + Daylight)

All original dark-theme assets are preserved in `/public/images/dark/` (and dark hero keyframes remain at `/public/assets/hero-keyframe.webp`, `/public/assets/hero-depth.webp`, `/public/assets/hero-keyframe-mobile.webp`).
All light-theme high-key daylight studio assets live in `/public/images/light/`, `/public/assets/*-light.webp`, and `/public/brand/*-light.*`.

## 1. Team Mesh Assets (Dark + Light Pairings)
| Asset | Dark WebP / AVIF | Light WebP (`/images/light/team/`) | Grade / Notes |
| :--- | :--- | :--- | :--- |
| `qfp-chip-die` | `/images/team/qfp-chip-die.webp` | `/images/light/team/qfp-chip-die.webp` | Low-key dark vs high-key bone studio ESP32/QFP macro |
| `pcb-board-texture` | `/images/team/pcb-board-texture.webp` | `/images/light/team/pcb-board-texture.webp` | Obsidian PCB vs copper-on-bone seamless PCB trace |
| `robotic-gantry-arm` | `/images/team/robotic-gantry-arm.webp` | `/images/light/team/robotic-gantry-arm.webp` | Matte dark gantry vs ceramic-graphite daylight arm |
| `solder-spark-sprite` | `/images/team/solder-spark-sprite.webp` | `/images/light/team/solder-spark-sprite.webp` | Warm copper radial spark sprite |
| `copper-trace-overlay` | `/images/team/copper-trace-overlay.webp` | `/images/light/team/copper-trace-overlay.webp` | Copper PCB trace overlay |
| `mesh-bench-backdrop` | `/images/team/mesh-bench-backdrop.webp` | `/images/light/team/mesh-bench-backdrop.webp` | Dark workbench vs bright studio workshop bay |

## 2. Brand Logos & Social Metadata
| Asset | Purpose | Palette |
| --- | --- | --- |
| `/public/brand/logo-light.svg` | Full VB emblem for light surfaces & loader | Graphite `#1B1F1D→#3A403C`, brushed steel `#8A8F8B→#C9C5BB`, copper `#E0652F→#FF8A4C`, lime `#C6F24E` with `#121513` outline |
| `/public/brand/logo-mark-simple-light.svg` | Simplified ≤40px emblem for light navbar/admin | 2 copper traces, 3 ink-outlined lime nodes, 11-tooth steel gear |
| `/public/brand/og-image-light.png` | Light OpenGraph 1200×630 card | `#FBF9F4→#ECE7DC` studio cyclorama, light VB logo, `Bricolage Grotesque` + `JetBrains Mono` |
| `/public/brand/og-image.png` | Dark OpenGraph 1200×630 card | `#0B0F0E` dark forge backdrop, dark VB logo |
| `/public/favicon.svg`, `/src/app/icon.svg`, `/src/app/apple-icon.png`, `/public/brand/favicon-32.png`, `/public/brand/icon-192.png`, `/public/brand/icon-512.png` | Dual-theme icons | `#121513` badge with `#F4F1EA` bone rim + copper outline for readability on both light & dark tabs |

## 3. Daylight 3D Hero Assets (`/public/assets/` & `/public/images/light/workshop/`)
| File | Dimensions | Source |
| --- | --- | --- |
| `/public/assets/hero-keyframe-light.webp` | 1440×810 | Nano Banana high-key studio 6-axis ceramic/graphite/copper robotic arm + PCB sparks |
| `/public/assets/hero-depth-light.webp` | 960×540 | 3-band grayscale depth silhouette (`bg 0`, `arm 0.48..0.55`, `gripper 0.78`, `bench/PCB 0.88..0.94`) |
| `/public/assets/hero-keyframe-mobile-light.webp` | 810×1440 | Nano Banana 9:16 portrait ceramic/graphite/copper robotic arm + microchip sparks |
| `/public/images/light/workshop/hero-workshop-16x9.webp` | 1440×810 | Derived from daylight hero 16:9 studio keyframe |
| `/public/images/light/workshop/hero-workshop-9x16.webp` | 810×1440 | Derived from daylight hero 9:16 studio keyframe |
| `/public/images/light/workshop/pcb-foreground-blur.webp` | 1280×720 | Soft-blurred daylight ESP32 PCB foreground depth parallax plate |
| `/public/images/light/workshop/pcb-trace-seamless.webp` | 512×512 | Seamless copper-on-bone (`#B84A1E` / `#121513`) PCB trace pattern |
| `/public/images/light/workshop/film-grain-overlay.webp` | 256×256 | Warm subtle paper-grain tile (rendered at `≤ 0.05` opacity) |
| `/public/images/light/workshop/dust-embers-layer-512.webp` | 512×512 | Soft warm copper dust motes layer for multiply blend on light studio cards/stages |
| `/public/images/light/workshop/robotic-arm-silhouette-640.webp` | 640×360 | Light studio graphite robotic arm silhouette for mobile carousel backdrop |
| `/public/images/light/workshop/faculty-holo-sheen.webp` | 640×360 | Soft daylight specular sheen (`#FF8A4C` / `#FBF9F4` / `#123B3A`) |

## 4. Site Photography (`/public/images/light/`)
Generated via Nano Banana (`image-generator`) in high-key daylight studio grade (12 unique studio photographs; secondary macro/detail variants cropped from full-resolution studio originals using `sharp` after hitting the image-generation quota):
- **Workshop Backdrops (`workshop/`)**: `backdrop-iot-desk.webp` (+ `-640`), `backdrop-robot-servo.webp` (+ `-640`), `backdrop-cnc-printer.webp` (+ `-640`), `backdrop-drone-pcb.webp` (+ `-640`)
- **Activities**: `activity-clinics.webp`, `activity-cycles.webp`, `activity-challenges.webp`, `activity-openlab.webp`, `activity-collab.webp`, `activity-demos.webp`
- **Projects & Posters**: `project-rover.webp`, `project-mesh.webp`, `project-kinetic.webp`, `poster-kinetic-rig.webp`, `poster-workbench-ledger.webp`
- **About, Events, Journal & Macros**: `campus-studio.webp`, `hero-workshop.webp`, `event-hackathon.webp`, `about-blueprint-sketch.webp`, `about-cnc-laser.webp`, `about-testing-rig.webp`, `journal-hero-logbook.webp`, `journal-hardware.webp`, `macro-esp32.webp`, `macro-soldering.webp`, `macro-lora-mesh.webp`, `macro-hardware.webp`
