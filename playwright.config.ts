import { defineConfig, devices } from "@playwright/test";

/** See https://playwright.dev/docs/test-configuration. */
export default defineConfig({
  testDir: "./e2e",
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI ? "github" : "html",
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: "http://localhost:5173",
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
    command: process.env.CI ? "pnpm build && pnpm preview --port 5173" : "pnpm dev",
    url: "http://localhost:5173",
    reuseExistingServer: !process.env.CI,
    timeout: 300_000
  }
});
