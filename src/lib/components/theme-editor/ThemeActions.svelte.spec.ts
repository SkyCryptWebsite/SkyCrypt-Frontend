import { toast } from "svelte-sonner";
import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { DEFAULT_THEME } from "#lib/shared/themes/defaults";
import ThemeActions from "./ThemeActions.svelte";

it("says what is wrong when the shared theme is invalid", async () => {
  const error = vi.spyOn(toast, "error");
  const screen = await render(ThemeActions, {
    workingTheme: { ...DEFAULT_THEME, metadata: { ...DEFAULT_THEME.metadata, author: "" } },
    onReset: () => {},
    onSave: () => {}
  });

  await screen.getByRole("button", { name: "Copy Share URL" }).click();

  await expect.poll(() => error.mock.calls[0]?.[0]).toBe("Author is required");
});
