import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const assetsDir = path.join(root, "public", "assets");
const outFile = path.join(root, "src", "components", "home", "hero", "hero-assets.json");

function probe(filename) {
  return fs.existsSync(path.join(assetsDir, filename)) ? `/assets/${filename}` : null;
}

const videos = [
  probe("hero-loop.mp4"),
  probe("hero-loop-2.mp4"),
  probe("hero-loop-3.mp4"),
].filter(Boolean);

const manifest = {
  heroLoop: videos[0] ?? null,
  heroVideos: videos,
  heroKeyframe: probe("hero-keyframe.webp"),
  heroDepth: probe("hero-depth.webp"),
  heroLoopMobile: probe("hero-loop-mobile.mp4"),
  heroKeyframeMobile: probe("hero-keyframe-mobile.webp"),
  heroKeyframeLight: probe("hero-keyframe-light.webp"),
  heroDepthLight: probe("hero-depth-light.webp"),
  heroKeyframeMobileLight: probe("hero-keyframe-mobile-light.webp"),
};

fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify(manifest, null, 2) + "\n", "utf8");
console.log("[hero-assets-manifest]", manifest);
