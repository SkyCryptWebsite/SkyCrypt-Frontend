import { devices, expect, test, type Page } from "@playwright/test";

const inventoryRemotePattern = /\/_app\/remote\/.*\/getProfileInventory(?:\?|$)/;

async function expectRapidInventorySwitchToStayResponsive(page: Page) {
  const runtimeErrors: string[] = [];
  let inventoryRequestSeen = false;
  let finishInventoryRequest!: () => void;
  const inventoryRequestFinished = new Promise<void>((resolve) => {
    finishInventoryRequest = resolve;
  });

  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      /Batch has scheduled roots|invariant_violation|derived_inert|Unhandled promise rejection/i.test(message.text())
    ) {
      runtimeErrors.push(message.text());
    }
  });

  await page.route(inventoryRemotePattern, async (route) => {
    inventoryRequestSeen = true;

    try {
      const response = await route.fetch();
      await new Promise((resolve) => setTimeout(resolve, 1200));
      await route.fulfill({ response });
    } finally {
      finishInventoryRequest();
    }
  });

  await page.goto("/stats/tiltedhoney#Gear");

  const dismissNewsroom = page.getByRole("button", { name: "Close newsroom notifications" });
  await dismissNewsroom.click({ timeout: 1000 }).catch(() => undefined);
  await page.evaluate(async () => {
    await Promise.all((await caches.keys()).map((cacheName) => caches.delete(cacheName)));
  });

  const inventoryButton = page.locator('button[data-id="Inventory"]');
  const petsButton = page.locator('button[data-id="Pets"]');
  await expect(inventoryButton).toBeVisible({ timeout: 30000 });

  await inventoryButton.click();
  await expect.poll(() => inventoryRequestSeen).toBe(true);
  await expect(page).toHaveURL(/#Inventory$/);
  await expect(page.getByText("Loading Inventory Data")).toBeVisible();

  await petsButton.click();
  await expect(page.locator('[data-section="Pets"]')).toBeVisible({ timeout: 2000 });
  await expect(page).toHaveURL(/#Pets$/);

  await inventoryRequestFinished;
  await expect(page.locator('[data-section="Pets"]')).toBeVisible();
  expect(runtimeErrors).toEqual([]);

  await inventoryButton.click();
  await expect(page.locator('[data-section="Inventory"]')).toBeVisible({ timeout: 2000 });
  await expect(page.getByRole("tab", { name: "Inventory", exact: true })).toBeVisible({ timeout: 5000 });
  await expect(page).toHaveURL(/#Inventory$/);
  expect(runtimeErrors).toEqual([]);
}

test.describe("Profile Page", { tag: "@live" }, () => {
  test("sends the profile in the HTML and requests current data once", async ({ page, request }) => {
    expect(await (await request.get("/stats/tiltedhoney")).text()).toContain('data-id="Gear"');

    const requests: string[] = [];
    page.on("request", (r) => {
      const name = /\/_app\/remote\/[^/]+\/(\w+)/.exec(r.url())?.[1];
      if (name) requests.push(name);
    });
    await page.goto("/stats/tiltedhoney");
    await expect(page.locator('[data-section="Gear"]')).toBeVisible({ timeout: 30000 });

    expect(requests).not.toContain("getSavedProfileStats");
    expect(requests.filter((name) => name === "getSelectedProfileStats")).toHaveLength(1);
    expect(requests.filter((name) => name === "getProfileNetworth")).toHaveLength(1);
    expect(requests.filter((name) => name === "getProfileEmoji")).toHaveLength(1);
  });

  test("replaces the saved stats in the HTML with current ones", async ({ page }) => {
    await page.route("**/getSelectedProfileStats**", async (route) => {
      const response = await route.fetch();
      await route.fulfill({ response, body: (await response.text()).replaceAll("tiltedhoney", "currenthoney") });
    });
    await page.goto("/stats/tiltedhoney");
    await expect(page.locator("main").getByText("currenthoney").first()).toBeVisible({ timeout: 30000 });
    await expect(page.locator("section#Gear")).toBeVisible({ timeout: 30000 });
  });

  test("keeps the saved stats when the current ones fail", async ({ page }) => {
    await page.route("**/getSelectedProfileStats**", (route) => route.fulfill({ status: 500 }));
    const failed = page.waitForResponse(/getSelectedProfileStats/);
    await page.goto("/stats/tiltedhoney");
    await failed;
    await expect(page.locator("section#Gear")).toBeVisible({ timeout: 30000 });
    await expect(page.getByText("An unexpected error has occurred")).toHaveCount(0);
  });

  test("loads each tab's data once, when the tab is first opened", async ({ page }) => {
    const requests: string[] = [];
    page.on("request", (r) => {
      if (r.url().includes("/getProfileSection")) requests.push(r.url());
    });
    const openTab = async (name: string) => {
      await page.locator(`button[data-id="${name}"]`).click();
      await expect(page.locator(`section#${name}`)).toBeVisible({ timeout: 30000 });
    };

    await page.goto("/stats/tiltedhoney");
    await expect(page.locator("section#Gear")).toBeVisible({ timeout: 30000 });
    expect(requests).toHaveLength(1);

    await openTab("Pets");
    expect(requests).toHaveLength(2);

    await openTab("Inventory");
    await openTab("Gear");
    await openTab("Pets");
    expect(requests).toHaveLength(2);
  });

  test("should switch away from inventory while it is loading", async ({ page }) => {
    await expectRapidInventorySwitchToStayResponsive(page);
  });
});

test.describe("Mobile Profile Page", { tag: "@live" }, () => {
  test.use({
    viewport: devices["iPhone 12"].viewport,
    userAgent: devices["iPhone 12"].userAgent,
    deviceScaleFactor: devices["iPhone 12"].deviceScaleFactor,
    isMobile: devices["iPhone 12"].isMobile,
    hasTouch: devices["iPhone 12"].hasTouch
  });

  test("should show item drawer on touch devices", async ({ page }) => {
    await page.goto("/stats/tiltedhoney#Gear");

    const dismissNewsroom = page.getByRole("button", { name: "Close newsroom notifications" });
    await dismissNewsroom.click({ timeout: 1000 }).catch(() => undefined);

    const item = page
      .locator("main [data-tooltip-trigger]")
      .filter({ has: page.locator("img[alt]") })
      .first();
    await expect(item).toBeVisible({ timeout: 30000 });
    await item.click();

    const drawer = page.locator('[data-slot="drawer-content"]').filter({ has: page.locator("[data-mctooltip]") });

    await expect(drawer).toBeVisible();
    await expect(drawer).toHaveCSS("position", "fixed");
    await expect(drawer).toBeInViewport();
    await expect(drawer.locator("[data-mctooltip]")).toBeVisible();
  });

  test("should switch away from inventory while it is loading", async ({ page }) => {
    await expectRapidInventorySwitchToStayResponsive(page);
  });
});
