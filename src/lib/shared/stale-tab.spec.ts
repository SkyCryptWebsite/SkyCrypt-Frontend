import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { reloadWhenUnused } from "./stale-tab";

const MINUTE = 60_000;
const reload = vi.fn();
const tab = { visibilityState: "hidden" };
let store: Map<string, string>;
let stop: () => void;

/** Loads the page in the same tab, which keeps its sessionStorage. */
function open(lastInput = Date.now()) {
  stop?.();
  stop = reloadWhenUnused(() => lastInput);
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T12:52:00Z") });
  vi.spyOn(Math, "random").mockReturnValue(0);
  store = new Map();
  tab.visibilityState = "hidden";
  vi.stubGlobal("document", tab);
  vi.stubGlobal("location", { reload });
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => store.set(key, value)
  });
});

afterEach(() => {
  stop();
  reload.mockReset();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

// Regression: a cached version.json made every open tab reload in a loop after a deploy.
it("doesn't reload again when the reloaded page still looks outdated", () => {
  reload.mockImplementation(() => open());
  open();
  vi.advanceTimersByTime(30 * MINUTE);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("still picks up a later release", () => {
  open();
  vi.advanceTimersByTime(MINUTE);
  open();
  vi.advanceTimersByTime(90 * MINUTE);
  expect(reload).toHaveBeenCalledTimes(2);
});

it("spreads the reloads of all open tabs", () => {
  vi.mocked(Math.random).mockReturnValue(0.5);
  open();
  vi.advanceTimersByTime(14 * MINUTE);
  expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(2 * MINUTE);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("leaves a tab alone while someone is using it", () => {
  tab.visibilityState = "visible";
  open();
  vi.advanceTimersByTime(10 * MINUTE);
  expect(reload).not.toHaveBeenCalled();
  vi.advanceTimersByTime(MINUTE);
  expect(reload).toHaveBeenCalledTimes(1);
});

it("doesn't reload when it can't remember that it did", () => {
  vi.stubGlobal("sessionStorage", {
    getItem: () => {
      throw new DOMException("Storage is blocked", "SecurityError");
    }
  });
  open();
  vi.advanceTimersByTime(30 * MINUTE);
  expect(reload).not.toHaveBeenCalled();
});
