import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import WithContext from "../../../test-utils/WithContext.svelte";
import ThemeEditor from "./ThemeEditor.svelte";

describe("ThemeEditor", () => {
  it("keeps edits to the draft until the source changes or is reset", async () => {
    await render(WithContext, { component: ThemeEditor });
    const name = page.getByLabelText("Theme Name");
    const author = page.getByLabelText("Author");
    const original = (name.element() as HTMLInputElement).value;
    const originalAuthor = (author.element() as HTMLInputElement).value;

    await name.fill("Edited");
    await author.fill("Tester");
    await expect.element(name).toHaveValue("Edited");

    await page.getByRole("button", { name: "Reset Changes" }).click();
    await expect.element(name).toHaveValue(original);
    await expect.element(author).toHaveValue(originalAuthor);

    await name.fill("Edited again");
    await page.getByLabelText("Start From").click();
    const option = page.getByRole("option").last();
    const forked = option.element().textContent?.trim();
    await option.click();
    await expect.element(name).toHaveValue(`${forked} (Copy)`);
    await expect.element(author).toHaveValue("You");

    await author.fill("Tester");
    await expect.element(name).toHaveValue(`${forked} (Copy)`);
    await expect.element(author).toHaveValue("Tester");
  });
});
