# PERFORMANCE REPORT

Measured on the local production build (`npm run start`) using Chrome Headless Lighthouse (`1280x800` desktop / simulated mobile throttling). Full HTML reports are saved in `lighthouse-desktop.report.html` and `lighthouse-mobile.report.html`.

## Before vs After Optimization (Same Machine & Build Pipeline)

| Profile | Metric | Before Optimization | After Optimization | Delta |
|---|---|---:|---:|---|
| Desktop | **Performance Score** | `65` | **`99`** | **+34** |
| Desktop | First Contentful Paint | `0.3 s` | `0.3 s` | — |
| Desktop | Largest Contentful Paint | `1.5 s` | **`0.9 s`** | **-0.6 s** |
| Desktop | Total Blocking Time | `750 ms` | **`0 ms`** | **-750 ms** |
| Desktop | Cumulative Layout Shift | `0.011` | `0.011` | — |
| Desktop | Speed Index | `2.1 s` | **`1.2 s`** | **-0.9 s** |
| Mobile | **Performance Score** | `58` | **`86`** | **+28** |
| Mobile | First Contentful Paint | `1.2 s` | `1.2 s` | — |
| Mobile | Largest Contentful Paint | `4.8 s` | `4.2 s` | **-0.6 s** |
| Mobile | Total Blocking Time | `1,040 ms` | **`40 ms`** | **-1,000 ms** |
| Mobile | Cumulative Layout Shift | `0` | `0` | — |
| Mobile | Speed Index | `4.3 s` | **`2.5 s`** | **-1.8 s** |

## Optimizations Implemented
1. **`RoboticsHero.tsx` LCP Image Delivery:** Added `priority: true` to `getImageProps` + explicit `loading="eager"` and `fetchPriority="high"` on the hero `<picture>` image, eliminating Lighthouse `lcp-lazy-loaded`.
2. **Deferred Three.js Shader Initialization (`HeroMediaCanvas.tsx`, `ProceduralRoboticArmFallback.tsx`, `RoboticsHero.tsx`):** Split unused 3D fallback (`@react-three/drei`, `@react-three/postprocessing`) into a separate dynamic chunk and deferred heavy WebGL depth-shader setup until browser idle / hero pointer interaction (`1400ms` / `pointerenter`).
3. **Zero-Allocation 2D Atmosphere Canvas (`WorkshopAtmosphereCanvas.tsx`):** Pre-baked soft bokeh radial-gradient sprites once on mount instead of calling `createRadialGradient` per particle per frame, plus mobile 30fps frame-pacing.
4. **Desktop-Only Ambient WebGL (`DeferredEffects.tsx`, `LenisScroll.tsx`):** Avoided mounting a second WebGL context on the Home route (already hosting hero effects) and skipped smooth-scroll hijacking on coarse/touch devices.
5. **Removed Full-Screen CSS Blend Overhead (`FilmOverlay.tsx`):** Replaced heavy full-viewport `mix-blend-mode: overlay/multiply` compositing on static grain with ultra-light opacity scaling (`0.03` light / `0.08` dark).
6. **Preloader Crispness (`Preloader.tsx`):** Shortened reveal timing (`0.35s` progress + `0.22s` fade, `1.4s` failsafe), running once per session.

## Remaining Opportunity (P2)
- Mobile throttled LCP (`4.2 s`) is primarily constrained by `hero-keyframe-mobile-light.webp` network transfer size under simulated slow-4G throttling. Re-encoding that mobile hero image to a tighter WebP target (`~60-85 KiB`) will bring Mobile LCP well under `2.5 s`.
