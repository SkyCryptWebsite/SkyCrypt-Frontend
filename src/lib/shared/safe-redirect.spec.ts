import { expect, it } from "vitest";
import { safeRedirect } from "./safe-redirect";

it("only sends people to pages on this site after signing in", () => {
  const origin = "https://sky.shiiyu.moe";
  const go = (redirectTo?: string) => {
    const url = new URL(`${origin}/login`);
    if (redirectTo !== undefined) url.searchParams.set("redirectTo", redirectTo);
    return safeRedirect(url);
  };
  expect(go("/newsroom/a-post")).toBe(`${origin}/newsroom/a-post`);
  expect(go("/.//evil.com")).toBe(`${origin}//evil.com`);
  const elsewhere = [
    undefined,
    "https://evil.com",
    "//evil.com",
    "/\\evil.com",
    "\t//evil.com",
    "javascript:x",
    "https://["
  ];
  for (const target of elsewhere) expect(go(target)).toBe(`${origin}/dashboard`);
});
