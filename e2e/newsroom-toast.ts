import type { Page } from "@playwright/test";

/** Closes the newsroom toast whenever it covers something the test uses. It only shows if the database has a post. */
export async function closeNewsroomToast(page: Page) {
  await page.addLocatorHandler(page.getByRole("button", { name: "Close newsroom notifications" }), (close) =>
    close.click()
  );
}
