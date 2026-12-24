import { expect, test } from "@playwright/test";

test.describe("Search Flow", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should search and redirect to profile page", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Enter username");
    await searchInput.pressSequentially("Technoblade", { delay: 20 });
    await searchInput.press("Enter");

    await page.waitForURL(/\/stats\//, { timeout: 15000 });
  });

  test("should trigger search on blur", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Enter username");
    await searchInput.pressSequentially("Technoblade", { delay: 20 });
    await searchInput.press("Tab");

    await page.waitForURL(/\/stats\//, { timeout: 15000 });
  });

  test("should show error for non-existent user", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Enter username");
    await searchInput.pressSequentially("zzNotExist12345", { delay: 20 });
    await searchInput.press("Enter");

    await expect(page.getByText("No Minecraft player has that name or UUID.")).toBeVisible({ timeout: 15000 });
  });

  test("keeps a search submitted before the page is interactive", async ({ browser }) => {
    const context = await browser.newContext({ javaScriptEnabled: false });
    const page = await context.newPage();
    await page.goto("/");
    const searchInput = page.getByPlaceholder("Enter username");
    await searchInput.fill("zzNotExist12345");
    await searchInput.press("Enter");
    await expect(page).toHaveURL("/?search=zzNotExist12345");
    await context.close();
  });

  test("runs the search from the URL", async ({ page }) => {
    await page.goto("/?search=zzNotExist12345");

    await expect(page.getByText("No Minecraft player has that name or UUID.")).toBeVisible();
  });

  test("opens a page from the search menu and closes the menu", async ({ page }) => {
    const button = page.getByRole("banner").getByRole("button", { name: "Search" });
    await expect(async () => {
      await button.click();
      await expect(page.getByRole("dialog")).toBeVisible({ timeout: 1000 });
    }).toPass();
    await page.getByRole("dialog").getByRole("combobox").fill("leaderboards");
    await page.keyboard.press("Enter");

    await expect(page).toHaveURL("/leaderboards");
    await expect(page.getByRole("dialog")).toBeHidden();
  });
});
