import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSearchParams } from "./search-params.svelte.js";

const { goto, page } = vi.hoisted(() => ({ goto: vi.fn(), page: { url: new URL("http://localhost/") } }));
vi.mock("$app/navigation", () => ({ goto }));
vi.mock("$app/state", () => ({ page }));

const params = () =>
  useSearchParams(
    { page: 1, size: 25, q: "", status: "pending", request: "" },
    { size: [25, 50], status: ["pending", "all"] }
  );
const nextUrl = () => (goto.mock.lastCall?.[0] as URL).search;

describe("useSearchParams", () => {
  beforeEach(() => goto.mockClear());

  it("falls back to the defaults for values an old or edited link got wrong", () => {
    page.url = new URL("http://localhost/?page=-2&size=7&status=bogus&q=bot");
    expect(params().current).toEqual({ page: 1, size: 25, q: "bot", status: "pending", request: "" });
    page.url = new URL("http://localhost/?page=3&size=50&status=all");
    expect(params().current).toMatchObject({ page: 3, size: 50, status: "all" });
  });

  it("returns to page 1 when a filter changes, but not when a request opens", () => {
    page.url = new URL("http://localhost/?page=3");
    params().set({ status: "all" });
    expect(nextUrl()).toBe("?status=all");
    params().set({ request: "abc" });
    expect(nextUrl()).toBe("?page=3&request=abc");
  });

  it("adds a history entry unless asked to replace it", () => {
    page.url = new URL("http://localhost/");
    params().set({ status: "all" });
    expect(goto.mock.lastCall?.[1]).toMatchObject({ replace: false });
    params().set({ q: "b" }, { replace: true });
    expect(goto.mock.lastCall?.[1]).toMatchObject({ replace: true });
  });
});
