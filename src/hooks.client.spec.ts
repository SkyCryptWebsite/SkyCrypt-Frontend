import { beforeEach, expect, it, vi } from "vitest";

const { navigating, reload, page } = vi.hoisted(() => {
  const page = { hoveredLink: null as object | null };
  const reload = vi.fn();
  vi.stubGlobal("window", new EventTarget());
  const location = { pathname: "/", href: "", reload };
  vi.stubGlobal("location", location);
  vi.stubGlobal("sessionStorage", { getItem: () => null, setItem: () => {} });
  vi.stubGlobal("document", { querySelector: () => page.hoveredLink });
  return { navigating: { to: null as { url: URL } | null }, reload, page };
});
vi.mock("$app/state", () => ({ navigating }));
vi.mock("evlog/client", () => ({ initLog: () => {}, setIdentity: () => {}, log: { error: () => {} } }));

await import("./hooks.client");

const CHROME = "Failed to fetch dynamically imported module: https://sky.shiiyu.moe/_app/immutable/";
const SAFARI = "Importing a module script failed.";

/** What happens when a chunk that a newer deploy removed fails to load. */
function fail(message: string) {
  const event = Object.assign(new Event("vite:preloadError", { cancelable: true }), { payload: new Error(message) });
  window.dispatchEvent(event);
  return { handled: event.defaultPrevented, reloads: reload.mock.calls.length, opened: location.href };
}

const IGNORED = { handled: false, reloads: 0, opened: "" };
const RELOADED = { handled: true, reloads: 1, opened: "" };

beforeEach(() => {
  reload.mockClear();
  location.href = "";
  navigating.to = null;
  page.hoveredLink = null;
});

// Regression: hovering a link in a tab older than the last deploy reloaded the page and lost a typed comment.
it("doesn't reload when only a hovered link's page is missing", () => {
  expect(fail(`${CHROME}nodes/12.B8x.js`)).toEqual(IGNORED);
  page.hoveredLink = {};
  expect(fail(SAFARI)).toEqual(IGNORED);
});

it.for([`${CHROME}chunks/Dungeons.C1y.js`, SAFARI])("reloads for a missing part of the open page: %s", (message) => {
  expect(fail(message)).toEqual(RELOADED);
});

it("loads the page the visitor clicked from the server", () => {
  page.hoveredLink = {};
  navigating.to = { url: new URL("https://sky.shiiyu.moe/newsroom") };
  expect(fail(`${CHROME}nodes/12.B8x.js`)).toEqual({
    handled: true,
    reloads: 0,
    opened: "https://sky.shiiyu.moe/newsroom"
  });
});
