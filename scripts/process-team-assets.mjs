import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const OUT_DIR = path.join(process.cwd(), "public", "images", "team");
fs.mkdirSync(OUT_DIR, { recursive: true });

const ARTIFACT_DIR =
  "C:\\Users\\jaswa\\.gemini\\antigravity\\brain\\8a374775-7286-4881-a0ce-762dbb786bc2";

const SOURCES = {
  qfp: path.join(ARTIFACT_DIR, "raw_qfp_die_1797432551601.jpg"),
  pcb: path.join(ARTIFACT_DIR, "pcb_dark_copper_texture_v3_1797432636078.jpg"),
  arm: path.join(ARTIFACT_DIR, "gantry_arm_hero_render_1797432672510.jpg"),
  benchBase: path.join(process.cwd(), "public", "images", "macro-esp32.webp"),
};

async function makeBlur(inputBufferOrPath) {
  const buf = await sharp(inputBufferOrPath)
    .resize(16, 16, { fit: "inside" })
    .webp({ quality: 45 })
    .toBuffer();
  return `data:image/webp;base64,${buf.toString("base64")}`;
}

async function savePair(name, pipelineOrBuffer) {
  const base = sharp(pipelineOrBuffer);
  const webpPath = path.join(OUT_DIR, `${name}.webp`);
  const avifPath = path.join(OUT_DIR, `${name}.avif`);
  await base.clone().webp({ quality: 84, effort: 5 }).toFile(webpPath);
  await base.clone().avif({ quality: 62, effort: 4 }).toFile(avifPath);
  const blur = await makeBlur(webpPath);
  const statWebp = fs.statSync(webpPath).size;
  const statAvif = fs.statSync(avifPath).size;
  return { name, webpPath: `/images/team/${name}.webp`, avifPath: `/images/team/${name}.avif`, blur, statWebp, statAvif };
}

async function run() {
  const manifest = [];

  // 1. QFP Chip Die (512x512)
  const qfpBuf = await sharp(SOURCES.qfp)
    .resize(512, 512, { fit: "cover" })
    .toBuffer();
  manifest.push(await savePair("qfp-chip-die", qfpBuf));

  // 2. Dark PCB Board Texture (1024x1024)
  const pcbBuf = await sharp(SOURCES.pcb)
    .resize(1024, 1024, { fit: "cover" })
    .toBuffer();
  manifest.push(await savePair("pcb-board-texture", pcbBuf));

  // 3. Robotic Gantry Arm (1280x720 with smooth pure-black alpha keying)
  const { data: armRaw, info: armInfo } = await sharp(SOURCES.arm)
    .resize(1280, 720, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 1 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  for (let i = 0; i < armRaw.length; i += 4) {
    const r = armRaw[i];
    const g = armRaw[i + 1];
    const b = armRaw[i + 2];
    const lum = Math.max(r, g, b);
    if (lum < 12) {
      armRaw[i + 3] = 0;
    } else if (lum < 32) {
      armRaw[i + 3] = Math.round(((lum - 12) / 20) * 255);
    }
  }
  const armBuf = await sharp(armRaw, {
    raw: { width: armInfo.width, height: armInfo.height, channels: 4 },
  })
    .png()
    .toBuffer();
  manifest.push(await savePair("robotic-gantry-arm", armBuf));

  // 4. Solder-glow & spark sprite (256x256 transparent alpha)
  const sparkSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
    <defs>
      <radialGradient id="core" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#FFF5E6" stop-opacity="1"/>
        <stop offset="18%" stop-color="#FF8A4C" stop-opacity="0.92"/>
        <stop offset="48%" stop-color="#E0652F" stop-opacity="0.42"/>
        <stop offset="100%" stop-color="#E0652F" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="128" cy="128" r="118" fill="url(#core)"/>
    <g stroke="#FFCF99" stroke-linecap="round" opacity="0.88">
      <line x1="128" y1="22" x2="128" y2="62" stroke-width="2.5"/>
      <line x1="128" y1="194" x2="128" y2="234" stroke-width="2.5"/>
      <line x1="22" y1="128" x2="62" y2="128" stroke-width="2.5"/>
      <line x1="194" y1="128" x2="234" y2="128" stroke-width="2.5"/>
      <line x1="56" y1="56" x2="84" y2="84" stroke-width="2"/>
      <line x1="172" y1="172" x2="200" y2="200" stroke-width="2"/>
      <line x1="200" y1="56" x2="172" y2="84" stroke-width="2"/>
      <line x1="84" y1="172" x2="56" y2="200" stroke-width="2"/>
    </g>
    <circle cx="128" cy="128" r="14" fill="#FFF7EC" opacity="0.95"/>
  </svg>`;
  manifest.push(await savePair("solder-spark-sprite", Buffer.from(sparkSvg)));

  // 5. Copper trace overlay SVG -> raster (1280x720 transparent alpha)
  const traceSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">
    <g fill="none" stroke="#E0652F" stroke-width="1.4" opacity="0.32">
      <path d="M 40 120 H 240 L 300 180 H 540"/>
      <path d="M 40 132 H 232 L 292 192 H 520"/>
      <path d="M 1240 160 H 1020 L 960 220 H 740"/>
      <path d="M 1240 580 H 980 L 910 510 H 680"/>
      <path d="M 60 600 H 310 L 380 530 H 590"/>
      <path d="M 640 30 V 140 L 690 190 V 260"/>
      <path d="M 640 690 V 580 L 590 530 V 460"/>
    </g>
    <g fill="none" stroke="#C6F24E" stroke-width="1" opacity="0.24">
      <circle cx="48" cy="48" r="10"/><circle cx="1232" cy="48" r="10"/>
      <circle cx="48" cy="672" r="10"/><circle cx="1232" cy="672" r="10"/>
    </g>
    <g fill="#E0652F" opacity="0.45">
      <circle cx="540" cy="180" r="3"/><circle cx="740" cy="220" r="3"/>
      <circle cx="680" cy="510" r="3"/><circle cx="590" cy="530" r="3"/>
    </g>
  </svg>`;
  manifest.push(await savePair("copper-trace-overlay", Buffer.from(traceSvg)));

  // 6. Workshop Bench Backdrop (1280x720 graded low-key obsidian/copper)
  const benchBuf = await sharp(SOURCES.benchBase)
    .resize(1280, 720, { fit: "cover" })
    .modulate({ brightness: 0.45, saturation: 0.78 })
    .tint({ r: 17, g: 26, b: 24 })
    .toBuffer();
  manifest.push(await savePair("mesh-bench-backdrop", benchBuf));

  // Write team-assets.ts
  const blurMap = Object.fromEntries(manifest.map((m) => [m.webpPath, m.blur]));
  const tsOut = `// Auto-generated Team Mesh asset paths and blur placeholders\nexport const TEAM_MESH_BLUR: Record<string, string> = ${JSON.stringify(
    blurMap,
    null,
    2
  )};\n`;
  fs.mkdirSync(path.join(process.cwd(), "src", "components", "team", "mesh"), {
    recursive: true,
  });
  fs.writeFileSync(
    path.join(process.cwd(), "src", "components", "team", "mesh", "team-assets.ts"),
    tsOut,
    "utf8"
  );

  // Write docs/asset-manifest.md
  const mdRows = manifest
    .map(
      (m) =>
        `| \`${m.name}\` | \`${m.webpPath}\` (${Math.round(m.statWebp / 1024)} KB) | \`${m.avifPath}\` (${Math.round(m.statAvif / 1024)} KB) | Low-key obsidian/teal-copper Forge grade |`
    )
    .join("\n");
  const mdOut = `# Team Mesh Asset Manifest

Generated and optimized assets stored under \`/public/images/team/\` (WebP + AVIF + base64 blur placeholders in \`src/components/team/mesh/team-assets.ts\`).

| Asset | WebP | AVIF | Grade / Notes |
| :--- | :--- | :--- | :--- |
${mdRows}
`;
  fs.mkdirSync(path.join(process.cwd(), "docs"), { recursive: true });
  fs.writeFileSync(path.join(process.cwd(), "docs", "asset-manifest.md"), mdOut, "utf8");

  console.log("Processed Team Mesh assets:", manifest.map((m) => m.name).join(", "));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
