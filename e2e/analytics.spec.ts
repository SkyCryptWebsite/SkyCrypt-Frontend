import { expect, test } from "@playwright/test";

test("starts Google Analytics only after the consent defaults", async ({ page }) => {
  // A dev server that was already running has no measurement ID, so analytics are off there.
  test.skip(!process.env.CI && !process.env.E2E_PORT, "needs the server Playwright starts");
  await page.goto("/about");

  const commands = await page.evaluate(() =>
    (window as unknown as { dataLayer: unknown[][] }).dataLayer.map(([name]) => name)
  );
  expect(commands).toEqual(["consent", "consent", "js", "config"]);
});
