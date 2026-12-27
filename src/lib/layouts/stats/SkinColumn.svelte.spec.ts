import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import SkinColumn from "./SkinColumn.svelte";

vi.mock("$ctx", () => ({ getPreferences: () => ({ performanceMode: true }) }));

// Keeps the test from downloading skins.
vi.stubGlobal("Image", class {});

const view = (username: string) => Promise.resolve({ profile: { username, uuid: username } });

it("keeps the still skin when current stats replace the saved ones", async () => {
  const { container, rerender } = await render(SkinColumn, { ign: "honey", profileView: view("honey") });
  const skin = () => container.querySelector("[data-avatar-root]");
  await expect.poll(skin).not.toBeNull();
  const first = skin();

  await rerender({ profileView: view("honey") });
  await new Promise((resolve) => setTimeout(resolve, 400));
  expect(skin()).toBe(first);

  await rerender({ ign: "other", profileView: new Promise(() => {}) });
  await expect.poll(skin).toBeNull();
});
