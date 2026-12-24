import { expect, test } from "@playwright/test";

test("finds a player on a leaderboard and marks their row @live", async ({ page }) => {
  await page.goto("/leaderboards/skill:farming");

  const search = page.getByLabel("Find a player on this leaderboard");
  await expect(async () => {
    await search.fill("tiltedhoney");
    await search.press("Enter");
    await expect(page).toHaveURL(/#entry-/, { timeout: 3000 });
  }).toPass();

  const row = page.locator('tr[data-linked="true"]');
  await expect(row).toContainText("tiltedhoney");
  await expect(row).toBeInViewport();

  await search.fill("zzNotExist12345");
  await search.press("Enter");
  await expect(page.getByText("No Minecraft player has that name or UUID.")).toBeVisible();
});
