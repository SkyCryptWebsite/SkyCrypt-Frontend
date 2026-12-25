import { defineConfig, devices } from "@playwright/test";

const port = process.env.E2E_PORT || "5173";
const origin = `http://localhost:${port}`;

/** See https://playwright.dev/docs/test-configuration. */
export default defineConfig({
  testDir: "./e2e",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? "github" : "html",
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: origin,
    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: "on-first-retry",
    /* Screenshot only on failure */
    screenshot: "only-on-failure"
  },
  /* Test timeout */
  timeout: 30_000,
  /* Expect timeout */
  expect: {
    timeout: 10_000
  },
  /* Configure projects for major browsers */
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
    env: { ORIGIN: origin, PUBLIC_ORIGIN: origin },
    // A server on a chosen port may belong to another checkout, so only the default one is reused.
    reuseExistingServer: !process.env.CI && !process.env.E2E_PORT,
    timeout: 300_000
  }
});
