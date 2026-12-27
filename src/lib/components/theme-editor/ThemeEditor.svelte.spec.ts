import type { InternalStateContext } from "$ctx/internal.svelte";
import { ThemeContext } from "$ctx/themes.svelte";
import * as devalue from "devalue";
import { setMode } from "mode-watcher";
import { flushSync } from "svelte";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import { page } from "vitest/browser";
import { DEFAULT_THEME } from "#lib/shared/themes/defaults";
import type { ThemeV5 } from "#lib/shared/themes/schema";
import ThemeEditor from "./ThemeEditor.svelte";

const context = vi.hoisted(() => ({}) as { internalState: InternalStateContext; themes: ThemeContext });
vi.mock("$ctx", () => ({
  getInternalState: () => context.internalState,
  getThemeContext: () => context.themes
}));

const root = document.documentElement;
const saved: ThemeV5 = {
  schema: 5,
  modes: { dark: { cssVars: { radius: "1rem", background: "#112233" } }, light: { cssVars: {} } },
  metadata: { ...DEFAULT_THEME.metadata, id: "mine", name: "Mine", author: "Me" }
};
const storedThemes = (): ThemeV5[] => devalue.parse(localStorage.getItem("skycryptThemes")!);
const pageRadius = () => getComputedStyle(root).getPropertyValue("--radius");

describe("ThemeEditor", () => {
  let cleanup: () => void;

  /** Starts with one saved theme, which is also the active one. */
  async function openEditor(themeEditorId: string | null) {
    localStorage.setItem("skycryptThemes", devalue.stringify([saved]));
    localStorage.setItem("skycryptActiveTheme", "mine");
    root.dataset.theme = "mine";
    cleanup = $effect.root(() => {
      const internalState = $state({ themeEditorOpen: true, themeEditorId });
      context.internalState = internalState as InternalStateContext;
      context.themes = new ThemeContext();
    });
    flushSync();
    await vi.waitFor(() => expect(context.themes.activeTheme?.metadata.id).toBe("mine"));
    return render(ThemeEditor);
  }

  beforeEach(() => {
    root.classList.add("dark");
    setMode("dark");
    // A transition would still set the theme after the test.
    document.startViewTransition = undefined!;
  });
  afterEach(() => {
    cleanup();
    Reflect.deleteProperty(document, "startViewTransition");
    localStorage.clear();
    root.classList.remove("dark");
    delete root.dataset.theme;
  });

  it("keeps edits to the draft until the source changes or is reset", async () => {
    await openEditor(null);
    const name = page.getByLabelText("Theme Name");
    const author = page.getByLabelText("Author");
    const startFrom = page.getByLabelText("Start From");

    await name.fill("Edited");
    await author.fill("Tester");
    await expect.element(startFrom).not.toHaveTextContent("Edited");

    await page.getByRole("button", { name: "Reset Changes" }).click();
    await expect.element(name).toHaveValue("Mine (Copy)");
    await expect.element(author).toHaveValue("You");

    await name.fill("Edited again");
    await startFrom.click();
    await page.getByRole("option", { name: "Default Theme" }).click();
    await expect.element(name).toHaveValue("Default Theme (Copy)");
    await expect.element(startFrom).toHaveTextContent("Default Theme");

    await name.fill("Mine, but better");
    await expect.element(name).toHaveValue("Mine, but better");
    await expect.element(startFrom).toHaveTextContent("Default Theme");
  });

  it("saves a new theme next to the active one", async () => {
    await openEditor(null);

    await page.getByLabelText("Theme Name").fill("Second");
    await page.getByRole("button", { name: "Save Theme" }).click();

    await vi.waitFor(() => expect(storedThemes().map((theme) => theme.metadata.name)).toEqual(["Mine", "Second"]));
  });

  it("replaces the theme that is being edited", async () => {
    await openEditor("mine");

    await page.getByLabelText("Theme Name").fill("Renamed");
    await page.getByRole("button", { name: "Save Theme" }).click();

    await vi.waitFor(() => expect(storedThemes().map((theme) => theme.metadata.name)).toEqual(["Renamed"]));
  });

  it("previews every edit, also after saving, without storing a preview as the active theme", async () => {
    const editor = await openEditor("mine");
    const radius = page.getByLabelText("Base Corner Radius");

    await radius.fill("2rem");
    await vi.waitFor(() => expect(pageRadius()).toBe("2rem"));
    expect(localStorage.getItem("skycryptActiveTheme")).toBe("mine");

    await page.getByRole("button", { name: "Save Theme" }).click();
    await vi.waitFor(() => expect(storedThemes()[0].modes.dark.cssVars.radius).toBe("2rem"));
    await radius.fill("3rem");
    await vi.waitFor(() => expect(pageRadius()).toBe("3rem"));

    await editor.unmount();
    expect(pageRadius()).toBe("2rem");
  });

  it("shows the other mode's default colors right after switching", async () => {
    const style = document.createElement("style");
    style.textContent = ":root.dark { --background: #000000 } :root.light { --background: #ffffff }";
    document.head.append(style);
    await openEditor("mine");
    const background = page.getByLabelText("Background", { exact: true });

    await expect.element(background).toHaveValue("#112233");
    await page.getByRole("button", { name: "Light", exact: true }).click();
    await expect.element(background).toHaveValue("#ffffff");
    style.remove();
  });

  it("keeps the code tab in step with changes made elsewhere", async () => {
    await openEditor("mine");
    await page.getByRole("tab", { name: "Code (JSON)" }).click();
    const code = page.getByLabelText("Theme JSON");

    await code.fill("{ nope");
    await expect.element(page.getByText(/^Error: /)).toBeVisible();
    await expect.element(code).toHaveValue("{ nope");

    await page.getByLabelText("Theme Name").fill("Renamed");
    await expect.element(page.getByText(/^Error: /)).not.toBeInTheDocument();
    expect(JSON.parse((code.element() as HTMLTextAreaElement).value).metadata.name).toBe("Renamed");

    await code.fill('{"metadata":{"name":"Typed"}}');
    await expect.element(page.getByLabelText("Theme Name")).toHaveValue("Typed");
    await expect.element(code).toHaveValue('{"metadata":{"name":"Typed"}}');

    await page.getByRole("button", { name: "Reset Changes" }).click();
    expect(JSON.parse((code.element() as HTMLTextAreaElement).value).metadata.name).toBe("Mine");
  });
});
