import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, "public", "assets");
const outFile = path.join(root, "src", "components", "home", "hero", "hero-assets.json");

function probe(filename) {
  return fs.existsSync(path.join(assetsDir, filename)) ? `/assets/${filename}` : null;
}

const manifest = {
  heroLoop: probe("hero-loop.mp4"),
  heroKeyframe: probe("hero-keyframe.webp"),
  heroDepth: probe("hero-depth.webp"),
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("[hero-assets-manifest]", manifest);
