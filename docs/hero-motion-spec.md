# Hero Motion Specification (1:1 Parity Reference)

Source modules studied:
- `src/components/home/hero/RoboticsHero.tsx`
- `src/components/home/hero/HeroMediaCanvas.tsx`
- `src/components/home/hero/HeroOverlayCanvas.tsx`
- `src/components/home/hero/WorkshopAtmosphereCanvas.tsx`
- `src/components/home/hero/bc-hero.css`

---

## 1. Layout, Composition & Viewport Fit
- Section height: `h-[calc(100svh-64px)] min-h-[540px]` on mobile; `md:h-auto md:min-h-[calc(100svh-72px)]` on desktop.
- Two-column editorial stage: foreground text + CTAs anchored in left `max-w-xl` container (`z-20`), robotic arm + PCB scene weighted to right-center (`object-[62%_44%]` desktop, `object-[52%_100%]` mobile) and bleeding off the right/bottom edges.
- Directional readability scrim (`z-0` top of media stack): horizontal gradient on `md+` protecting the left text zone (`96%` opaque at `0%`, `86%` at `34%`, `22%` at `62%`, `52%` at `100%`), vertical top/bottom scrim on `< md`, plus radial edge vignette.

---

## 2. Depth Parallax & 3D Shader Motion (`HeroMediaCanvas.tsx`)
- **Active on**: Desktop `md+` (`tier !== "LOW"` when `heroKeyframe` and `heroDepth` exist); `dpr` capped by tier (`LOW: 1.25/1.35`, `MEDIUM: 1.5`, `HIGH: 1.75`).
- **3-Band Depth Segmentation** (`uDepthMap.r`):
  - Background band: `depth < 0.24`, speed factor `0.25`.
  - Midground band (robotic arm body): `0.24..0.72` (`smoothstep(0.18,0.3,depth) * (1 - smoothstep(0.68,0.8,depth))`), speed factor `0.65`.
  - Foreground band (gripper & PCB bench): `depth > 0.72` (`smoothstep(0.68,0.8,depth)`), speed factor `1.15`.
- **Cursor + Ambient Drift Parallax**:
  - Pointer normalized `[-1, 1]` on `pointermove` (plus `DeviceOrientationEvent` `gamma/30`, `(beta-45)/30` fallback on touch).
  - Target UV offset: `targetX = px * 0.015 + sin(t * 0.42) * 0.004`, `targetY = py * 0.013 + cos(t * 0.36) * 0.003`, clamped to `[-0.02, 0.02]`.
  - Exponential frame smoothing: `lerp(..., 1 - exp(-5 * dt))`.
  - Applied as `swayedUv - uOffset * (depth - 0.22) * layerSpeed`.
- **Arm Sway & Micro-Shake**:
  - Mid-layer rotational sway: `sin(t * (2π / 8.0)) * 0.0104 rad` (`±0.6°` over `8s` sine) pivoted at `(0.76, 0.36)` + vertical bob `armWave * 0.0038 * midMask`.
  - Handheld camera micro-shake: `x = sin(t*1.9)*0.00025 + cos(t*3.1)*0.00014`, `y = cos(t*2.3)*0.00025 + sin(t*2.7)*0.00014`.
- **Rack Focus Pull + Dolly**:
  - Rack focus `uFocusDist`: pulls from `0.15` (background) to `0.78` (PCB/gripper) over `1.6s` with `expo.out` (`1 - 2^(-10 * p)`), then breathes `±0.035 * sin(t * 0.65)`.
  - Circle of confusion (`allowDepthBlur` on `HIGH` tier): `abs(depth - uFocusDist) * 14.0 * uBlurAmount`, with `uBlurAmount = 0.42 + (1 - rackEase) * 1.45`.
  - Dolly-in ping-pong (`uDolly`): `1.08 + (0.5 - 0.5 * cos(t * 2π / 20.0)) * 0.06` (`1.08 → 1.14` over `20s`).
  - CSS dolly fallback (`bc-hero-dolly`): `scale(1.08)` → `scale(1.14) translate3d(-0.8%, -0.6%, 0)` over `20s ease-in-out infinite alternate`.
- **Procedural 6-Axis Fallback (`ProceduralRoboticArmFallback`)**:
  - 6s 4-phase IK cycle (`reach = sin(cyclePhase * π)`), turret `sin(t * 0.52) * 0.22 - 0.18`, shoulder `-0.38 + reach * 0.3`, elbow `0.96 - reach * 0.4`, wrist rotation, gripper pinch `0.52..0.78`, `52 * particleScale` instanced sparks, placement burst at `cyclePhase >= 0.48`.

---

## 3. Atmospheric Particles, Sparks, Smoke & Light (`WorkshopAtmosphereCanvas.tsx` + `bc-hero.css`)
- **Performance Governor & Pause**:
  - Pauses automatically when `IntersectionObserver` (`rootMargin: "120px 0px", threshold: 0.01`) is off-screen, `document.hidden` is true, or `prefers-reduced-motion: reduce`.
  - DPR capped at `1.5` desktop / `1.25` mobile.
- **Volumetric Light Shafts**:
  - Diagonal beam from top-right (`0.68..0.96 * width`) down toward solder origin (`desktop: 0.675w, 0.635h`; `mobile: 0.57w, 0.685h`), swaying by `sin(t * 0.35) * 18 + px * 16`, intensified by `flashLevel` (`exp(-4.5 * dt)`).
- **Dust Motes & Bokeh Orbs**:
  - Pool: `36` desktop / `22` mobile, depth `0.25..1.0`.
  - Near bokeh (`depth > 0.78`): radius `3.2..6.0px`, base alpha `0.14`; far dust: `1.1..2.4px`, base alpha `0.26`.
  - Drift upward/sideways with pointer parallax `px * depth * 14`, `py * depth * 10`, twinkle `0.65 + 0.35 * sin(t * 1.3 + phase)`.
- **Soldering Sparks & Cadence**:
  - Pool: `44` desktop / `26` mobile.
  - Triggered immediately on `burstSignal` change (`24` desktop / `16` mobile sparks) and automatically every `3.0–5.2s` (`2.8 + rand*1.6` after burst, `3.0 + rand*2.2` steady).
  - Gravity `410` desktop / `340` mobile, bench bounce at `origin.y + 38` (`vy *= -0.32`, `vx *= 0.65`), lifetime `0.48–1.13s`.
  -Triggers `onSparkBurst()` → `flashActive` (`220ms` burst flash + `bc-hero-flare` scaleX `0.94 → 1.12`, opacity `0.44 → 0.96`).
- **Solder Smoke Wisps & SMD LEDs**:
  - `8` desktop / `5` mobile rising radial smoke wisps (`life: 4.5s`, max alpha `0.065`).
  - `4` desktop / `3` mobile pulsing SMD LEDs (`rates 1.7..3.2`) shifting subtly with pointer (`px * 5`, `py * 4`).
- **CSS Light Layers (`bc-hero.css`)**:
  - `bc-hero-godrays`: `5.6s` pulsing conic shafts (`opacity 0.48 ↔ 0.88`).
  - `bc-hero-teal-fill`: `4.0s` alternating ambient fill (`opacity 0.46..0.86`).
  - `bc-hero-fg-pcb`: foreground blurred PCB layer (`opacity 0.45`) floating `±0.8%` over `18s`.

---

## 4. Entrance Choreography, Magnetic CTAs & Scroll Exit (`RoboticsHero.tsx`)
- **Session Entrance (`buildclub-hero-intro-v2`)**:
  - First visit per session:
    - `t = 0.00s`: `mediaWrapRef` scales `1.06 → 1.0` (`1.2s`, `expo.out`).
    - `t = 0.15s`: Headline lines (`line1Ref`, `line2Ref`) slide from `yPercent: 110 → 0` inside `overflow: hidden` masks (`0.9s`, `stagger: 0.08`, `power3.out`), restoring `overflow: visible` on complete.
    - `t = 0.62s`: CTA row fades/rises `opacity: 0 → 1`, `y: 12 → 0` (`0.55s`, `power3.out`).
    - `t = 0.90s`: `bc-hero-glow-once` pulse fires (`1.35s`, `cubic-bezier(0.16, 1, 0.3, 1)`).
    - `t = 0.98s`: `setBurstSignal` + `triggerBurstFlash()` fires opening solder spark burst & lens flare.
  - Subsequent visits in session: skips initial slide-in, triggers immediate `burstSignal`.
- **Magnetic CTAs (`HeroMagnetic`)**:
  - Desktop fine-pointer magnetic offset clamped to `±12px` (`delta * 0.18`, `75ms linear` track, `340ms cubic-bezier(0.16,1,0.3,1)` return).
- **Scroll Exit Push (`applyExitScroll`)**:
  - Progress `exitP = clamp((72 - rect.top) / rect.height, 0, 1)`.
  - `mediaWrapRef`: `scale(1 + exitP * 0.09)`, `opacity: max(0.24, 1 - exitP * 0.76)`.
  - `contentWrapRef`: `translate3d(0, -exitP * 42px, 0)`, `opacity: max(0.28, 1 - exitP * 0.72)`.
  - Scrolling back up cleanly restores `exitP = 0` resting transforms/opacity.
- **Reduced Motion**:
  - Disables R3F `DepthRackFocusPlane`, `WorkshopAtmosphereCanvas`, dolly/godray/PCB animations, magnetic offsets, and GSAP entrance; displays crisp static keyframe immediately.
