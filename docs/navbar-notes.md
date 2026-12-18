# Navbar Design Research Notes

Studied four modern benchmark sites with the browser agent (`linear.app`, `lusion.co`, `basement.studio`, `raycast.com`; `locomotive.ca` returned HTTP 403 and was skipped):

- **Hierarchy & CTA Restraint (`linear.app`, `raycast.com`)**: Keeping primary navigation flat and reserving high-contrast solid fill strictly for a single primary CTA (`Sign up` / `Download` -> `JOIN US`) creates instant visual priority while keeping secondary links (`Contact`) quiet.
- **Container & Chrome Discipline (`lusion.co`, `basement.studio`)**: Over full-bleed dark/3D heroes, a transparent header with zero heavy blur or clutter lets the stage breathe, transitioning cleanly to a high-opacity dark surface once scrolled.
- **Active State & Micro-Telemetry (`basement.studio`, `lusion.co`)**: Crisp active indicators (dots or sliding underlines) and restrained mono accents communicate route state and polish without expanding header height.
- **Immersive Mobile Overlay (`basement.studio`, `linear.app`)**: Collapsing on small viewports to logo + morphing menu trigger, then revealing oversized stacked navigation over a subtle dark atmospheric backdrop with a pinned bottom CTA keeps 360px layouts uncluttered and legible.
- **Zero-Jitter Scroll Stability**: Avoiding layout shift during state changes—and keeping transitions transform/opacity-driven with solid dark surfaces instead of heavy `backdrop-filter`—preserves 60fps scrolling across desktop and mobile.
