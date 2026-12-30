import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT || "5173";
const origin = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "html",
  use: {
    baseURL: origin,
    trace: "on-first-retry",
    screenshot: "only-on-failure"
  },
  expect: {
    timeout: 10_000
  },
  projects: [
    {
      name: "chromium",
      use: {
        ...devices["Desktop Chrome"],
        // The ad provider's consent popup covers the page and blocks clicks.
        launchOptions: { args: ["--host-resolver-rules=MAP *.nitropay.com ~NOTFOUND"] }
      }
    }
  ],
  // CI tests the production build: a cold dev server reloads pages while it optimizes dependencies.
  webServer: {
    command: process.env.CI
      ? `pnpm build && pnpm preview --port ${port} --strictPort`
      : `pnpm dev --port ${port} --strictPort`,
    url: origin,
    env: { ORIGIN: origin, PUBLIC_GA_MEASUREMENT_ID: "G-E2E" },
    // A server on a chosen port may belong to another checkout, so only the default one is reused.
    reuseExistingServer: !process.env.CI && !process.env.E2E_PORT,
    timeout: 300_000
  }
});
