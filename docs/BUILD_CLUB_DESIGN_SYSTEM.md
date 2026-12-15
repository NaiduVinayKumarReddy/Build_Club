# BUILD CLUB — Design System & Stitch Atelier Specification

**Project:** BUILD CLUB — The Industrial Kinetic Atelier  
**Institution:** Vishnu Institute of Technology, Bhimavaram, Andhra Pradesh, India  
**Stitch Atelier Project:** `projects/10729360971677118791` (*BUILD CLUB — Industrial Kinetic Atelier*)  
**Stitch Design System Asset:** `assets/13300359206459374631` (*BUILD CLUB — Industrial Kinetic Atelier*)

---

## 1. Stitch MCP Exploration & Generated Visual References

Using the connected Stitch MCP server, a dedicated **Industrial Kinetic Atelier** design system and screen references were created:

| Resource | ID | Title / Role |
| --- | --- | --- |
| Design System | `assets/13300359206459374631` | `BUILD CLUB — Industrial Kinetic Atelier` |
| Desktop Home Screen | `projects/10729360971677118791/screens/042c0226c4ec423e96e31a113f58ef4c` | `BUILD CLUB — Industrial Kinetic Atelier` (2560px) |
| Events & Projects Screen | `projects/10729360971677118791/screens/9bcb75c9199445e089186f189433e41e` | `BUILD CLUB — Events Control & Build Archive` (2560px) |

---

## 2. Curated Palette

| Token | Hex | Semantic Role |
| --- | --- | --- |
| Deep Obsidian | `#101412` | Primary canvas (`--background`) |
| Graphite | `#1B211F` | Workshop card & console surface (`--surface`) |
| Gunmetal | `#343D39` | Machined hairline borders & structural rails (`--border`) |
| Molten Copper | `#D66A3D` | Primary action, energy, hammer impact (`--accent`) |
| Brushed Titanium | `#BCC4BE` | Secondary body ink & metallic trims (`--text-secondary`) |
| Warm Concrete | `#E8E5DB` | Editorial contrast bands & light plates (`--concrete`) |
| Electric Lime | `#C8F169` | Active telemetry, live states, indicators (`--accent-secondary`) |
| Soft White | `#F7F6F0` | Primary display & reading ink (`--text-primary`) |

---

## 3. Typography System

- **Display & Headings:** `Space Grotesk` (`--font-space-grotesk`) — oversized editorial headlines, tight negative tracking (`-0.035em`).
- **Body & UI:** `Manrope` (`--font-manrope`) — crisp legibility across essays, forms, and admin tables.
- **Technical Metadata & Serials:** `IBM Plex Mono` (`--font-ibm-plex-mono`) — `tabular-nums`, coordinates (`16.5449° N, 81.5212° E`), serial indices (`EVT // 01`, `PRJ // 01`, `ACT // 01`).

---

## 4. Institutional Logo Integration

- **Exact Asset Path:** `public/images/vishnu.png` (`451×451` PNG)
- **Rendering Rule:** Mounted inside a crisp `Soft White (#F7F6F0)` precision-machined frame with `object-contain` to preserve 100% original aspect ratio, legibility, and color fidelity across dark Obsidian surfaces without cropping or distortion.
- **Placements:** Header institutional lockup (`SiteHeader`), Footer (`SiteFooter`), Home Institutional Home card (`src/app/page.tsx`), About (`src/app/about/page.tsx`), Join (`src/app/join/page.tsx`), Contact (`src/app/contact/page.tsx`), and Admin (`AdminShell`, `admin/login`).

---

## 5. Signature 3D Hero — THE BUILD ENGINE & HAMMER STRIKE

Implemented in `src/components/3d/BuildEngineCanvas.tsx` & `src/components/3d/BuildEngineHero.tsx`:
- Industrial T-slot workbench + cast anvil with copper isolation plate.
- Multi-part Build Engine (Forged Gunmetal Core, Brushed Titanium Gimbal, Molten Copper Induction Collar, Borosilicate Telemetry Shield, Engraved BUILD CLUB insignia).
- Keyframed **Hammer Strike** sequence: anticipation lift → accelerated downward swing → impact → 44-particle GPU `InstancedMesh` molten sparks → expanding surface shockwave → molten copper emissive pulse → Electric Lime insignia reveal → damped camera micro-shake + optional Web Audio metallic anvil clang.
- Interactive controls: **Strike Forge** replay, **Disassemble / Assemble** separation, clickable part annotations, cursor-reactive inertia, scroll-linked camera orbit, and WebGL/reduced-motion fallback.
