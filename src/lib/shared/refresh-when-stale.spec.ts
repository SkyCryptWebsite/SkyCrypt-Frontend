import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { refreshWhenStale } from "./refresh-when-stale";

const refresh = vi.fn();
const tab = { visibilityState: "visible" };
const network = { onLine: true };

beforeEach(() => {
  vi.useFakeTimers();
  refresh.mockReset();
  tab.visibilityState = "visible";
  network.onLine = true;
  vi.stubGlobal("document", tab);
  vi.stubGlobal("navigator", network);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("refreshes on the first call, because a cached page can arrive outdated", () => {
  refreshWhenStale(refresh)();
  expect(refresh).toHaveBeenCalledTimes(1);
});

it("refreshes at most once a minute when someone clicks through pages quickly", () => {
  const check = refreshWhenStale(refresh);
  check();
  vi.advanceTimersByTime(59_000);
  check();
  expect(refresh).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(1_000);
  check();
  expect(refresh).toHaveBeenCalledTimes(2);
});

it.for([
  [
    "hidden",
    () => {
      tab.visibilityState = "hidden";
    }
  ],
  [
    "offline",
    () => {
      network.onLine = false;
    }
  ]
] as const)("skips a tab that is %s and catches up afterwards", ([, leave]) => {
  const check = refreshWhenStale(refresh);
  leave();
  check();
  expect(refresh).not.toHaveBeenCalled();
  tab.visibilityState = "visible";
  network.onLine = true;
  check();
  expect(refresh).toHaveBeenCalledTimes(1);
});
