// Turns workshop photos into line drawings for the page headers and the home page.
// The results are committed, so this only runs again when a photo changes.
// Usage: node scripts/make-blueprints.mjs [name ...]
import sharp from "sharp";

const OUT = "public/images/blueprint";
const DRAWINGS = {
  rover: ["public/images/light/activity-cycles.webp", { gain: 9 }],
  motors: ["public/images/light/activity-challenges.webp", { gain: 9 }],
  gantry: ["public/images/light/about-cnc-laser.webp", { gain: 9 }],
  soldering: ["public/images/light/activity-clinics.webp", { gain: 9 }],
  arms: ["public/images/light/activity-demos.webp", { gain: 9 }],
  printer: ["public/images/light/activity-collab.webp", { gain: 9 }],
  drafting: ["public/images/light/about-blueprint-sketch.webp", { gain: 10 }],
  bench: ["public/images/light/about-testing-rig.webp", { gain: 9 }],
};

const only = process.argv.slice(2);
for (const [name, [file, { gain }]] of Object.entries(DRAWINGS)) {
  if (only.length && !only.includes(name)) continue;
  const base = sharp(file).resize({ width: 1280 }).greyscale().median(3);
  const { data, info } = await base.clone().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const soft = async (sigma) =>
    sharp(data, { raw: { width: w, height: h, channels: 1 } }).blur(sigma).toColourspace("b-w").raw().toBuffer();
  // Difference of two blurs leaves only the edges, like a pen following the outline
  const [fine, wide] = await Promise.all([soft(1), soft(2.6)]);
  const line = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i += 1) {
    const edge = Math.max(0, wide[i] - fine[i] - 2.2) * gain * 2.6;
    const at = i * 4;
    line[at] = 220;
    line[at + 1] = 239;
    line[at + 2] = 237;
    line[at + 3] = Math.min(255, edge);
  }
  const result = await sharp(line, { raw: { width: w, height: h, channels: 4 } })
    .webp({ quality: 60, alphaQuality: 45, effort: 6 })
    .toFile(`${OUT}/${name}.webp`);
  console.log(name, `${w}x${h}`, Math.round(result.size / 1024) + " KB");
}
