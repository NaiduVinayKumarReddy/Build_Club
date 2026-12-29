import { spawn } from "node:child_process";
import fs from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";

const require = createRequire(import.meta.url);

function resolveNextBin(projectRoot) {
  const candidates = [
    path.join(projectRoot, "node_modules", "next", "dist", "bin", "next"),
    "/node_modules/next/dist/bin/next",
  ];

  if (process.env.NODE_PATH) {
    for (const dir of process.env.NODE_PATH.split(path.delimiter)) {
      if (dir) {
        candidates.push(path.join(dir, "next", "dist", "bin", "next"));
      }
    }
  }

  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  try {
    return require.resolve("next/dist/bin/next", {
      paths: [projectRoot, "/node_modules", ...(module.paths || [])],
    });
  } catch {
    return null;
  }
}

const projectRoot = process.cwd();
const buildIdPath = path.join(projectRoot, ".next", "BUILD_ID");
if (!fs.existsSync(buildIdPath)) {
  console.error(
    `[start-server] Missing Next.js production build at "${path.join(projectRoot, ".next")}". Run "npm run build" before "npm start".`
  );
  process.exit(1);
}

const nextBin = resolveNextBin(projectRoot);
if (!nextBin) {
  console.error(
    "[start-server] Unable to locate next/dist/bin/next in ./node_modules, /node_modules, or NODE_PATH."
  );
  process.exit(1);
}

const port = String(process.env.PORT || "3000").trim();
const host = String(process.env.HOSTNAME || "0.0.0.0").trim();
const extraArgs = process.argv.slice(2);

const nodePaths = [
  path.join(projectRoot, "node_modules"),
  "/node_modules",
  ...(process.env.NODE_PATH ? process.env.NODE_PATH.split(path.delimiter) : []),
].filter((p, idx, arr) => Boolean(p) && fs.existsSync(p) && arr.indexOf(p) === idx);

const childEnv = {
  ...process.env,
  NODE_ENV: process.env.NODE_ENV || "production",
  ...(nodePaths.length > 0 ? { NODE_PATH: nodePaths.join(path.delimiter) } : {}),
};

const child = spawn(
  process.execPath,
  [nextBin, "start", "-H", host, "-p", port, ...extraArgs],
  {
    cwd: projectRoot,
    env: childEnv,
    stdio: "inherit",
  }
);

const forwardSignal = (signal) => {
  if (!child.killed) {
    child.kill(signal);
  }
};

process.on("SIGINT", () => forwardSignal("SIGINT"));
process.on("SIGTERM", () => forwardSignal("SIGTERM"));

child.on("exit", (code, signal) => {
  if (signal) {
    process.kill(process.pid, signal);
    return;
  }
  process.exit(code ?? 0);
});
