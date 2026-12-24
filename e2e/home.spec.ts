import { expect, test } from "@playwright/test";

test.describe("Home Page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
  });

  test("should display validation error for invalid username", async ({ page }) => {
    const searchInput = page.getByPlaceholder("Enter username");
    await searchInput.fill("!!invalid!!");
    await searchInput.press("Tab");

    await expect(page.getByText(/Please enter a valid Minecraft username or UUID/i)).toBeVisible();
  });

  test("removes a favorite with the keyboard and stays on the page", async ({ page }) => {
    const favorite = { uuid: "20934ef9488c465180a78f861586b4cf", ign: "Refraction" };
    await page.evaluate((f) => localStorage.setItem("skycryptFavorites", JSON.stringify([f])), favorite);
    await page.reload();

    const remove = page.getByRole("button", { name: "Remove Refraction from favorites" });
    await remove.focus();
    await remove.press("Enter");

    await expect(page.getByText("No favorites set!")).toBeVisible();
    await expect(page).toHaveURL("/");
  });
});
