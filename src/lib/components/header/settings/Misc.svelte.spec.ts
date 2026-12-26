import { tick } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import { SettingsTab } from "#lib/components/header/types";
import WithContext from "../../../../test-utils/WithContext.svelte";
import Settings from "./Settings.svelte";

vi.mock("#lib/shared/release-channel", () => ({ isBeta: false, switchReleaseChannel: vi.fn() }));
vi.mock("$ctx", async (original) => ({
  ...(await original<typeof import("$ctx")>()),
  getPreferences: () => ({ keybind: "/", sectionOrder: [] }),
  getEnabledPacks: () => ({ current: [], initialized: true }),
  getPacksContext: () => ({ current: [] })
}));

describe("Misc settings", () => {
  afterEach(() => vi.useRealTimers());

  it("keeps listening for a full five seconds after a second click", async () => {
    await render(WithContext, { component: Settings });
    await page.getByRole("button", { name: "Settings" }).click();
    await page.getByRole("tab", { name: SettingsTab.Misc }).click();
    const keybind = page.getByRole("button", { name: "/", exact: true });
    await expect.element(keybind).toBeVisible();
    const button = keybind.element() as HTMLButtonElement;

    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    button.click();
    vi.advanceTimersByTime(4000);
    button.click();
    vi.advanceTimersByTime(4000);
    await tick();
    expect(button.textContent).toContain("Press a key");

    vi.advanceTimersByTime(1000);
    await tick();
    expect(button.textContent).toContain("/");
  });
});
