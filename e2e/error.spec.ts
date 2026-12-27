import { expect, test } from "@playwright/test";

test("names the player it can't find", async ({ page }) => {
  await page.goto("/stats/zzNonExistent99");

  await expect(page.getByText("Can't find zzNonExistent99")).toBeVisible({ timeout: 15000 });
  await expect(page.getByText("404")).toBeVisible();
  await expect(page).toHaveTitle(/zzNonExistent99/);
});
