import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { allowAction, nextActionAt } from "./rate-limit";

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

it("tells when a single action is allowed again, to the millisecond", () => {
  vi.setSystemTime(new Date("2026-10-03T12:00:00Z"));
  expect(nextActionAt("patron")).toBeNull();
  expect(allowAction("patron", 1, 60_000)).toBe(true);
  expect(nextActionAt("patron")).toEqual(new Date("2026-10-03T12:01:00Z"));
  vi.advanceTimersByTime(59_999);
  expect(allowAction("patron", 1, 60_000)).toBe(false);
  expect(nextActionAt("patron")).toEqual(new Date("2026-10-03T12:01:00Z"));
  vi.advanceTimersByTime(1);
  expect(nextActionAt("patron")).toBeNull();
  expect(allowAction("patron", 1, 60_000)).toBe(true);
});
