import { expect, test } from "@playwright/test";

test("shows the status, message and username for a non-existent user", async ({ page }) => {
  await page.goto("/stats/zzNonExistent99");

  await expect(page.getByText(/Failed to resolve|Something went wrong|Oops/i)).toBeVisible({ timeout: 15000 });
  await expect(page.getByText(/zzNonExistent99/i)).toBeVisible();
  await expect(page.getByText("404")).toBeVisible();
});
