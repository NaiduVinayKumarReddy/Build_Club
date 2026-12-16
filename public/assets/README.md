# BUILD CLUB — Hero Assets (`/public/assets/`)

These files are detected at predev/prebuild time by `scripts/hero-assets-manifest.mjs`, which writes `src/components/home/hero/hero-assets.json` (no `node:fs` at request time).

| Filename | Type | Aspect | Max Size | Role |
| :--- | :--- | :--- | :--- | :--- |
| `hero-loop.mp4` | Video (MP4 H.264, muted loop) | `16:9` | `<= 6 MB` | Primary animated hero background (optional Kling AI video) |
| `hero-keyframe.webp` | Image (WebP) | `16:9` | `<= 500 KB` | LCP poster & still keyframe (with depth parallax or Ken Burns) |
| `hero-depth.webp` | Image (WebP grayscale depth map) | `16:9` | `<= 350 KB` | Grayscale depth map (`white = near`, `black = far`) for R3F depth-parallax shader |

## Prompts

### `hero-keyframe.webp`
> Ultra-realistic cinematic photograph of a matte-black industrial 6-axis robotic arm with exposed orange-lit servo joints, precisely placing a microchip onto a glowing circuit board on a dark machined-steel workshop bench. Hot orange sparks, volumetric haze, shallow depth of field, anamorphic lens flare, 35mm film grain, strong orange rim light against teal-black shadows, subject on the RIGHT 60% of the frame, left 40% dark and uncluttered for headline text. Photorealistic, 8k.

### `hero-loop.mp4` (Kling AI image-to-video, 5s seamless loop, same keyframe as start & end frame)
> Slow cinematic push-in. The robotic arm precisely lowers a chip onto the circuit board, servo joints rotate smoothly, orange sparks drift upward, light haze moves, subtle camera dolly, steady realistic motion, no morphing.

### `hero-depth.webp`
> Grayscale depth map matching `hero-keyframe.webp` (`white = near foreground`, `black = far background`).
