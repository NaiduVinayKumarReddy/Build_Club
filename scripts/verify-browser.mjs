import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const CHROME_PATH = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";
const BASE_URL = process.env.BASE_URL || "http://localhost:3000";
const PHASE = process.argv[2] || "after";
const OUT_DIR = path.join(process.cwd(), "docs", "screenshots", PHASE);
fs.mkdirSync(OUT_DIR, { recursive: true });

const WIDTHS = [
  { w: 360, h: 800, mobile: true },
  { w: 390, h: 844, mobile: true },
  { w: 412, h: 915, mobile: true },
  { w: 768, h: 1024, mobile: true },
  { w: 1024, h: 768, mobile: false },
  { w: 1440, h: 900, mobile: false },
];

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.addEventListener("message", (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject, timer } = this.pending.get(msg.id);
        clearTimeout(timer);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    });
  }
  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener("open", resolve, { once: true });
      this.ws.addEventListener("error", reject, { once: true });
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`CDP timeout on ${method}`));
      }, 15000);
      this.pending.set(id, { resolve, reject, timer });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  close() {
    this.ws.close();
  }
}

async function waitForDevTools(port) {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (res.ok) return await res.json();
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error("Chrome DevTools did not start in time");
}

async function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function run() {
  const userDataDir = path.join(os.tmpdir(), `bc-chrome-audit-${Date.now()}`);
  fs.mkdirSync(userDataDir, { recursive: true });
  const port = 9231;

  const chrome = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${userDataDir}`,
      "--no-first-run",
      "--no-default-browser-check",
      "--disable-gpu-sandbox",
      "--window-size=1440,900",
      "about:blank",
    ],
    { stdio: "ignore" }
  );

  const report = [];
  try {
    const targets = await waitForDevTools(port);
    const pageTarget = targets.find((t) => t.type === "page") || targets[0];
    const cdp = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await cdp.connect();
    await cdp.send("Page.enable");
    await cdp.send("Runtime.enable");

    for (const route of ["/", "/team", "/gallery"]) {
      const routeSlug = route === "/" ? "home" : route.slice(1);
      for (const vp of WIDTHS) {
        await cdp.send("Emulation.setDeviceMetricsOverride", {
          width: vp.w,
          height: vp.h,
          deviceScaleFactor: vp.mobile ? 2 : 1,
          mobile: vp.mobile,
        });
        await cdp.send("Page.navigate", { url: `${BASE_URL}${route}` });
        await sleep(1600);

        const metricsRes = await cdp.send("Runtime.evaluate", {
          returnByValue: true,
          expression: `(() => {
            const doc = document.documentElement;
            const header = document.querySelector('header');
            const hero = document.querySelector('section[aria-label*="Hero"], .bc-hero');
            const footer = document.querySelector('footer');
            const faculty = document.getElementById('faculty-coordinators');
            const mobileTabs = document.querySelector('[aria-label="Mobile team view mode"]');
            const bottomNav = document.querySelector('nav[aria-label="Division chapter rail"]');
            return {
              scrollWidth: doc.scrollWidth,
              innerWidth: window.innerWidth,
              overflowX: doc.scrollWidth > window.innerWidth,
              scrollHeight: doc.scrollHeight,
              headerHeight: header ? Math.round(header.getBoundingClientRect().height) : 0,
              heroRect: hero ? {
                top: Math.round(hero.getBoundingClientRect().top),
                height: Math.round(hero.getBoundingClientRect().height),
                bottom: Math.round(hero.getBoundingClientRect().bottom),
              } : null,
              hasFacultyCoordinators: Boolean(faculty),
              hasOldMobileTabs: Boolean(mobileTabs),
              hasOldBottomRail: Boolean(bottomNav),
              footerHeight: footer ? Math.round(footer.getBoundingClientRect().height) : 0,
            };
          })()`,
        });

        const metrics = metricsRes.result?.value || {};
        report.push({ route, width: vp.w, height: vp.h, ...metrics });

        const shot = await cdp.send("Page.captureScreenshot", { format: "png" });
        fs.writeFileSync(path.join(OUT_DIR, `${routeSlug}_${vp.w}.png`), Buffer.from(shot.data, "base64"));

        if (route === "/" && vp.w === 390) {
          await cdp.send("Runtime.evaluate", { expression: "window.scrollTo(0, 920);" });
          await sleep(1100);
          const scrollShot = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT_DIR, `home_scroll_390.png`), Buffer.from(scrollShot.data, "base64"));

          await cdp.send("Runtime.evaluate", {
            expression: `(() => {
              const btn = document.querySelector('button[aria-label*="Open menu"], button[aria-label*="Close menu"]');
              if (btn) btn.click();
            })()`,
          });
          await sleep(450);
          const menuShot = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT_DIR, `header_menu_390.png`), Buffer.from(menuShot.data, "base64"));
        }

        if (route === "/team" && vp.w === 390) {
          await cdp.send("Runtime.evaluate", {
            expression: `(() => {
              const stage = document.querySelector('section[aria-label="Team 3D Showcase"]');
              if (stage) stage.scrollIntoView({ behavior: 'instant', block: 'start' });
            })()`,
          });
          await sleep(600);
          const stageShot = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT_DIR, `team_stage_390.png`), Buffer.from(stageShot.data, "base64"));

          await cdp.send("Runtime.evaluate", {
            expression: `(() => {
              const activeCard = document.querySelector('[aria-label*="Tap for skills"], [aria-label*="Tap to flip"]');
              if (activeCard) activeCard.click();
            })()`,
          });
          await sleep(500);
          const flipShot = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT_DIR, `team_flip_390.png`), Buffer.from(flipShot.data, "base64"));

          await cdp.send("Runtime.evaluate", {
            expression: `(() => {
              const btn = document.querySelector('button[aria-label*="Search"]');
              if (btn) btn.click();
            })()`,
          });
          await sleep(450);
          const searchShot = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT_DIR, `team_search_390.png`), Buffer.from(searchShot.data, "base64"));

          // Click "Club Lead" to verify search flies carousel to Club Lead (BC-02)
          await cdp.send("Runtime.evaluate", {
            expression: `(() => {
              const btns = Array.from(document.querySelectorAll('[role="dialog"] button'));
              const clubLeadBtn = btns.find(b => b.textContent && b.textContent.includes('Club Lead'));
              if (clubLeadBtn) clubLeadBtn.click();
            })()`,
          });
          await sleep(500);
          const jumpShot = await cdp.send("Page.captureScreenshot", { format: "png" });
          fs.writeFileSync(path.join(OUT_DIR, `team_search_jump_390.png`), Buffer.from(jumpShot.data, "base64"));
        }
      }
    }

    fs.writeFileSync(path.join(OUT_DIR, "metrics.json"), JSON.stringify(report, null, 2));
    console.log(JSON.stringify(report, null, 2));
    cdp.close();
  } finally {
    chrome.kill();
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {}
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
