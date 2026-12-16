# BUILD CLUB — Hero Assets (`/public/assets/`)

Detected at predev/prebuild time by `scripts/hero-assets-manifest.mjs`, which writes `src/components/home/hero/hero-assets.json` (no `node:fs` at request time).

| Filename | Type | Aspect | Max Size | Role |
| :--- | :--- | :--- | :--- | :--- |
| `hero-loop.mp4` (+ `hero-loop-2.mp4`, `hero-loop-3.mp4`) | Video (MP4 H.264, muted loop) | `16:9` | `<= 6 MB` | Desktop sequential background film (0.8s crossfades) |
| `hero-keyframe.webp` | Image (WebP) | `16:9` | `<= 500 KB` | Desktop LCP poster & depth-parallax still |
| `hero-depth.webp` | Image (WebP grayscale depth map) | `16:9` | `<= 350 KB` | Grayscale depth map (`white = near`, `black = far`) |
| `hero-loop-mobile.mp4` | Video (MP4 H.264, muted loop) | `9:16` | `<= 6 MB` | Mobile (`< 768px`) vertical background film |
| `hero-keyframe-mobile.webp` | Image (WebP) | `9:16` | `<= 400 KB` | Mobile (`< 768px`) LCP poster & still |

## Kling AI Prompts

### `hero-keyframe` (16:9)
> Ultra-realistic cinematic photograph of a matte-black industrial 6-axis robotic arm with orange-lit servo joints placing a microchip onto a glowing circuit board on a dark machined-steel bench, hot orange sparks, volumetric haze, shallow depth of field, anamorphic flare, 35mm film grain, orange rim light with teal-black shadows, subject on the RIGHT 60%, left 40% dark and empty, photorealistic

### `hero-loop` (16:9, 5s, same image as start and end frame)
> Slow cinematic push-in, the arm lowers its gripper and places a chip on the circuit board, servo joints rotate smoothly, orange sparks burst and drift upward, haze moves, steady realistic motion, no morphing

### `hero-keyframe-mobile` (9:16)
> Ultra-realistic cinematic photograph of a matte-black industrial 6-axis robotic arm with orange-lit servo joints placing a microchip onto a glowing circuit board on a dark machined-steel bench, hot orange sparks, volumetric haze, shallow depth of field, anamorphic flare, 35mm film grain, orange rim light with teal-black shadows, vertical frame, subject in the lower 60%, dark empty space in the upper 40%, photorealistic

### `hero-loop-mobile` (9:16, 5s)
> Slow cinematic push-in, the arm lowers its gripper and places a chip on the circuit board, servo joints rotate smoothly, orange sparks burst and drift upward, haze moves, steady realistic motion, no morphing

### `hero-depth` (16:9)
> Grayscale depth map of `hero-keyframe` (near = white, far = black).
