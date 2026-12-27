import { expect, it } from "vitest";
import { GET } from "./+server";

it.for([
  ["https://sky.shiiyu.moe/stats/player", 400],
  ["https://sky.shiiyu.moe.example.com/", 403],
  ["not a url", 403],
  [null, 403]
] as const)("a request from %s without an image gets %i", async ([referer, status]) => {
  const request = new Request("https://sky.shiiyu.moe/api/image-proxy", { headers: referer ? { referer } : {} });
  expect((await GET({ request } as Parameters<typeof GET>[0])).status).toBe(status);
});
