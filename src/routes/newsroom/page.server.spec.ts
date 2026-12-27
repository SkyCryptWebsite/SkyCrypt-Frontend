import { expect, it, vi } from "vitest";
import { load as loadList } from "./+page.server";
import { load as loadPost } from "./[slug]/+page.server";

const databaseDown = vi.hoisted(() => () => Promise.reject(new Error("database down")));

vi.mock("#lib/server/auth", () => ({ auth: {} }));
vi.mock("#lib/server/newsroom", () => ({ getPublishedPost: databaseDown, listPublishedPosts: databaseDown }));

// Regression: the error page got the public cache header, so nginx kept showing it after the database was back.
it.for([
  ["list", loadList],
  ["post", loadPost]
] as const)("doesn't let caches keep a failed %s", async ([, load]) => {
  const setHeaders = vi.fn();
  const event = { url: new URL("https://sky.shiiyu.moe/newsroom"), params: { slug: "post" }, setHeaders };
  await expect(load(event as never)).rejects.toThrow("database down");
  expect(setHeaders).not.toHaveBeenCalled();
});
