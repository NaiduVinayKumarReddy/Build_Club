import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, "public", "images", "workshop");
fs.mkdirSync(OUT_DIR, { recursive: true });

async function makeBlur(input) {
  const buf = await sharp(input)
    .resize(16, 16, { fit: "inside" })
    .webp({ quality: 45 })
    .toBuffer();
  return `data:image/webp;base64,${buf.toString("base64")}`;
}

async function exportAsset(name, buffer, widths = []) {
  const entries = {};
  const base = sharp(buffer);
  const webpMain = path.join(OUT_DIR, `${name}.webp`);
  const avifMain = path.join(OUT_DIR, `${name}.avif`);
  await base.clone().webp({ quality: 84, effort: 5 }).toFile(webpMain);
  await base.clone().avif({ quality: 60, effort: 4 }).toFile(avifMain);
  entries[`/images/workshop/${name}.webp`] = await makeBlur(webpMain);

  for (const w of widths) {
    const sizedPath = path.join(OUT_DIR, `${name}-${w}.webp`);
    await sharp(buffer).resize({ width: w, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(sizedPath);
    entries[`/images/workshop/${name}-${w}.webp`] = await makeBlur(sizedPath);
  }
  return entries;
}

async function gradeWorkshopBackdrop(srcPath, targetW, targetH, warmTint = true) {
  // Unified color grade: deep obsidian-teal shadows, subtle copper/amber warmth, crushed contrast
  const graded = await sharp(srcPath)
    .resize(targetW, targetH, { fit: "cover", position: "center" })
    .modulate({ brightness: 0.72, saturation: 0.85 })
    .linear(1.12, -10)
    .toBuffer();

  const overlaySvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${targetW}" height="${targetH}">
    <defs>
      <radialGradient id="rim" cx="72%" cy="28%" r="65%">
        <stop offset="0%" stop-color="${warmTint ? "#E8672A" : "#C6F24E"}" stop-opacity="0.22"/>
        <stop offset="55%" stop-color="#172221" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="#07090B" stop-opacity="0.88"/>
      </radialGradient>
      <linearGradient id="vign" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#07090B" stop-opacity="0.72"/>
        <stop offset="50%" stop-color="#07090B" stop-opacity="0.18"/>
        <stop offset="100%" stop-color="#07090B" stop-opacity="0.9"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#rim)"/>
    <rect width="100%" height="100%" fill="url(#vign)"/>
  </svg>`;

  return sharp(graded)
    .composite([{ input: Buffer.from(overlaySvg), blend: "over" }])
    .webp({ quality: 88 })
    .toBuffer();
}

async function run() {
  const placeholders = {};

  // 1. Hero 16:9 & 9:16 optimized responsive variants
  const hero16x9 = await sharp(path.join(ROOT, "public/assets/hero-keyframe.webp")).toBuffer();
  Object.assign(placeholders, await exportAsset("hero-workshop-16x9", hero16x9, [960, 1440]));

  const hero9x16 = await sharp(path.join(ROOT, "public/assets/hero-keyframe-mobile.webp")).toBuffer();
  Object.assign(placeholders, await exportAsset("hero-workshop-9x16", hero9x16, [540, 810]));

  // 2a. Parallax layer: transparent robotic arm silhouette (derived from robotic-gantry-arm.webp)
  const armSrc = path.join(ROOT, "public/images/team/robotic-gantry-arm.webp");
  const { data: armRaw, info: armInfo } = await sharp(armSrc)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (let i = 0; i < armRaw.length; i += 4) {
    // Darken interior into high-contrast silhouette with subtle copper rim highlight
    const a = armRaw[i + 3];
    if (a > 0) {
      const lum = (armRaw[i] * 0.3 + armRaw[i + 1] * 0.59 + armRaw[i + 2] * 0.11);
      const rim = Math.max(0, lum - 70) * 1.1;
      armRaw[i] = Math.min(255, Math.round(14 + rim * 0.9));
      armRaw[i + 1] = Math.min(255, Math.round(18 + rim * 0.45));
      armRaw[i + 2] = Math.min(255, Math.round(20 + rim * 0.22));
    }
  }
  const armSilBuf = await sharp(armRaw, {
    raw: { width: armInfo.width, height: armInfo.height, channels: 4 },
  })
    .png()
    .toBuffer();
  Object.assign(placeholders, await exportAsset("robotic-arm-silhouette", armSilBuf, [640]));

  // 2b. Parallax layer: transparent floating dust & embers (1024x1024)
  const dustSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
    <defs>
      <radialGradient id="gOrange"><stop offset="0%" stop-color="#FFF2DC" stop-opacity="0.95"/><stop offset="35%" stop-color="#FF8A4C" stop-opacity="0.65"/><stop offset="100%" stop-color="#E8672A" stop-opacity="0"/></radialGradient>
      <radialGradient id="gDust"><stop offset="0%" stop-color="#F4F1EA" stop-opacity="0.48"/><stop offset="60%" stop-color="#B7C0BA" stop-opacity="0.16"/><stop offset="100%" stop-color="#B7C0BA" stop-opacity="0"/></radialGradient>
      <radialGradient id="gLime"><stop offset="0%" stop-color="#E5FF9E" stop-opacity="0.72"/><stop offset="50%" stop-color="#B6F23A" stop-opacity="0.25"/><stop offset="100%" stop-color="#B6F23A" stop-opacity="0"/></radialGradient>
    </defs>
    ${Array.from({ length: 42 }, (_, i) => {
      const cx = (i * 197 + 63) % 980 + 22;
      const cy = (i * 269 + 41) % 980 + 22;
      const r = i % 5 === 0 ? 18 : i % 3 === 0 ? 10 : 5;
      const fill = i % 7 === 0 ? "url(#gLime)" : i % 2 === 0 ? "url(#gOrange)" : "url(#gDust)";
      return `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}"/>`;
    }).join("")}
  </svg>`;
  Object.assign(placeholders, await exportAsset("dust-embers-layer", Buffer.from(dustSvg), [512]));

  // 2c. Parallax layer: transparent blurred PCB foreground frame (1280x720)
  const pcbSrc = path.join(ROOT, "public/images/team/pcb-board-texture.webp");
  const pcbTile = await sharp(pcbSrc).resize(1280, 720, { fit: "cover" }).blur(3.5).modulate({ brightness: 0.55 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let y = 0; y < pcbTile.info.height; y++) {
    for (let x = 0; x < pcbTile.info.width; x++) {
      const idx = (y * pcbTile.info.width + x) * 4;
      const ny = y / pcbTile.info.height;
      const nx = x / pcbTile.info.width;
      // Keep only lower/outer foreground edge visible, fade center smoothly to transparent
      const edgeMask = Math.max(0, Math.min(1, (ny - 0.52) * 2.2)) * (0.45 + 0.55 * Math.abs(nx - 0.5) * 2);
      pcbTile.data[idx + 3] = Math.round(edgeMask * 175);
    }
  }
  const pcbFgBuf = await sharp(pcbTile.data, { raw: pcbTile.info }).png().toBuffer();
  Object.assign(placeholders, await exportAsset("pcb-foreground-blur", pcbFgBuf, [640]));

  // 3. Four unified color-graded section backdrops
  Object.assign(
    placeholders,
    await exportAsset(
      "backdrop-iot-desk",
      await gradeWorkshopBackdrop(path.join(ROOT, "public/images/macro-esp32.webp"), 1280, 720, true),
      [640]
    )
  );
  Object.assign(
    placeholders,
    await exportAsset(
      "backdrop-robot-servo",
      await gradeWorkshopBackdrop(path.join(ROOT, "public/images/project-kinetic.webp"), 1280, 720, true),
      [640]
    )
  );
  Object.assign(
    placeholders,
    await exportAsset(
      "backdrop-cnc-printer",
      await gradeWorkshopBackdrop(path.join(ROOT, "public/images/about-cnc-laser.webp"), 1280, 720, true),
      [640]
    )
  );

  // Drone with circuit board backdrop: graded macro hardware + flight controller & quadrotor optics overlay
  const droneBase = await gradeWorkshopBackdrop(path.join(ROOT, "public/images/macro-hardware.webp"), 1280, 720, false);
  const droneSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <defs>
      <radialGradient id="propGlow1" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#FF8A4C" stop-opacity="0.34"/><stop offset="100%" stop-color="#FF8A4C" stop-opacity="0"/></radialGradient>
      <radialGradient id="fcGlow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#B6F23A" stop-opacity="0.32"/><stop offset="100%" stop-color="#B6F23A" stop-opacity="0"/></radialGradient>
    </defs>
    <g opacity="0.55" stroke="#E8672A" stroke-width="2" fill="none">
      <line x1="420" y1="220" x2="860" y2="500"/>
      <line x1="860" y1="220" x2="420" y2="500"/>
      <circle cx="420" cy="220" r="95" stroke-dasharray="18 10"/>
      <circle cx="860" cy="220" r="95" stroke-dasharray="18 10"/>
      <circle cx="420" cy="500" r="95" stroke-dasharray="18 10"/>
      <circle cx="860" cy="500" r="95" stroke-dasharray="18 10"/>
    </g>
    <circle cx="420" cy="220" r="110" fill="url(#propGlow1)"/>
    <circle cx="860" cy="500" r="110" fill="url(#propGlow1)"/>
    <rect x="570" y="300" width="140" height="120" rx="14" fill="#0B0F0E" fill-opacity="0.72" stroke="#B6F23A" stroke-opacity="0.45" stroke-width="2"/>
    <circle cx="640" cy="360" r="90" fill="url(#fcGlow)"/>
  </svg>`;
  const droneBuf = await sharp(droneBase)
    .composite([{ input: Buffer.from(droneSvg), blend: "screen" }])
    .webp({ quality: 86 })
    .toBuffer();
  Object.assign(placeholders, await exportAsset("backdrop-drone-pcb", droneBuf, [640]));

  // 4a. Seamless dark PCB-trace texture (512x512)
  const pcbSeamless = await sharp(pcbSrc).resize(512, 512, { fit: "cover" }).modulate({ brightness: 0.65, saturation: 0.8 }).toBuffer();
  Object.assign(placeholders, await exportAsset("pcb-trace-seamless", pcbSeamless));

  // 4b. Lightweight 256x256 film grain tile (replaces CPU-heavy SVG feTurbulence filter)
  const grainSize = 256;
  const grainBufRaw = Buffer.alloc(grainSize * grainSize * 4);
  let seed = 1337;
  for (let i = 0; i < grainSize * grainSize; i++) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const v = (seed >>> 24) & 0xff;
    const idx = i * 4;
    grainBufRaw[idx] = v;
    grainBufRaw[idx + 1] = v;
    grainBufRaw[idx + 2] = v;
    grainBufRaw[idx + 3] = 28;
  }
  const grainPng = await sharp(grainBufRaw, { raw: { width: grainSize, height: grainSize, channels: 4 } }).png().toBuffer();
  Object.assign(placeholders, await exportAsset("film-grain-overlay", grainPng));

  // 5. Faculty holographic sheen overlay (640x800 transparent)
  const holoSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="800" viewBox="0 0 640 800">
    <defs>
      <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#FF8A4C" stop-opacity="0.14"/>
        <stop offset="42%" stop-color="#FFFFFF" stop-opacity="0.03"/>
        <stop offset="52%" stop-color="#B6F23A" stop-opacity="0.12"/>
        <stop offset="100%" stop-color="#E8672A" stop-opacity="0.08"/>
      </linearGradient>
      <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(244,241,234,0.06)" stroke-width="1"/>
      </pattern>
    </defs>
    <rect width="640" height="800" fill="url(#grid)"/>
    <rect width="640" height="800" fill="url(#sheen)"/>
    <path d="M 20 56 V 20 H 56 M 584 20 H 620 V 56 M 20 744 V 780 H 56 M 584 780 H 620 V 744" fill="none" stroke="#B6F23A" stroke-opacity="0.55" stroke-width="2"/>
  </svg>`;
  Object.assign(placeholders, await exportAsset("faculty-holo-sheen", Buffer.from(holoSvg)));

  // Merge new blur placeholders into src/lib/data/blur-placeholders.ts
  const blurFile = path.join(ROOT, "src/lib/data/blur-placeholders.ts");
  const existingContent = fs.readFileSync(blurFile, "utf8");
  const existingMap = {};
  for (const match of existingContent.matchAll(/"([^"]+)":\s*"([^"]+)"/g)) {
    existingMap[match[1]] = match[2];
  }
  const merged = { ...existingMap, ...placeholders };
  const lines = Object.entries(merged)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  const outTs = `// Auto-generated blur placeholders for all optimized WebP stills\nexport const BLUR_PLACEHOLDERS: Record<string, string> = {\n${lines.join("\n")}\n};\n\nexport function getBlurDataURL(src: string | null | undefined): string | undefined {\n  if (!src) return undefined;\n  return BLUR_PLACEHOLDERS[src];\n}\n`;
  fs.writeFileSync(blurFile, outTs, "utf8");

  console.log(`Generated ${Object.keys(placeholders).length} workshop assets & updated blur-placeholders.ts`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
