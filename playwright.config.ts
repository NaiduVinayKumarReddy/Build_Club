import { defineConfig } from "playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 45_000,
  expect: {
    timeout: 10_000,
  },
  fullyParallel: false,
  reporter: [
    ["list"],
    // Shows failed tests on the GitHub run page itself
    ...(process.env.CI ? ([["github"]] as const) : []),
    ["html", { outputFolder: "reports/production-readiness/playwright-html", open: "never" }],
    ["json", { outputFile: "reports/production-readiness/playwright-results.json" }],
  ],
  use: {
    baseURL: "http://localhost:3000",
    channel: process.env.CI ? undefined : "chrome",
    headless: true,
    trace: "retain-on-failure",
  },
});
