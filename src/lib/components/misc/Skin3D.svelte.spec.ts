import { expect, it, vi } from "vitest";
import { render } from "vitest-browser-svelte";
import Skin3D from "./Skin3D.svelte";

const viewer = vi.hoisted(() => ({
  camera: { position: { set() {} } },
  controls: {},
  setSize() {},
  render() {},
  dispose() {},
  resetCape() {},
  loadSkin: vi.fn(async () => {}),
  loadCape: vi.fn()
}));
vi.mock("skinview3d", () => ({
  SkinViewer: vi.fn(function () {
    return viewer;
  }),
  IdleAnimation: vi.fn()
}));
vi.mock("$routes/contributors.remote", () => ({ getContributorSkins: async () => ["contributor-1", "contributor-2"] }));
vi.mock("#lib/shared/skin.remote", () => ({
  getSkinTextures: async (uuid: string) => ({ skinUrl: `skin-${uuid}`, capeUrl: `cape-${uuid}` })
}));

it("shows a player again after leaving while their cape was still downloading", async () => {
  const cape = Promise.withResolvers<void>();
  viewer.loadCape.mockReturnValueOnce(cape.promise).mockResolvedValue(undefined);
  const player = (uuid: string) => Promise.resolve({ uuid, username: uuid });
  const props = { ign: "alice", player: player("alice"), showStaticSkin: () => {} };
  const { rerender } = await render(Skin3D, props);
  await expect.poll(() => viewer.loadCape.mock.calls.length, { timeout: 5000 }).toBe(1);

  await rerender({ ign: "bob", player: new Promise(() => {}) });
  await expect.poll(() => viewer.loadSkin, { timeout: 3000 }).toHaveBeenLastCalledWith("contributor-1");
  cape.resolve();
  await new Promise((resolve) => setTimeout(resolve));

  await rerender({ ign: "alice", player: player("alice") });
  await expect.poll(() => viewer.loadCape.mock.calls.length, { timeout: 5000 }).toBe(2);
  expect(viewer.loadSkin).toHaveBeenLastCalledWith("skin-alice");
});
