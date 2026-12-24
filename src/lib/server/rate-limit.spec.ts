import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { allowAction } from "./rate-limit";

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

it("allows a number of actions per person within the window", () => {
  expect(allowAction("a", 2, 1000)).toBe(true);
  vi.advanceTimersByTime(600);
  expect(allowAction("a", 2, 1000)).toBe(true);
  expect(allowAction("a", 2, 1000)).toBe(false);
  expect(allowAction("b", 2, 1000)).toBe(true);
  vi.advanceTimersByTime(500);
  // The first one is over a second old, the second one isn't, and the refused one doesn't count.
  expect(allowAction("a", 2, 1000)).toBe(true);
  expect(allowAction("a", 2, 1000)).toBe(false);
});
