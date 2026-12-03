import { describe, it } from "vitest";
import { isHolidayForced, isHolidaySeason } from "./holiday";

describe("isHolidaySeason", () => {
  it.for<[Date, boolean]>([
    [new Date(2026, 11, 1), true],
    [new Date(2026, 11, 31, 23, 59), true],
    [new Date(2027, 0, 6, 23, 59), true],
    [new Date(2027, 0, 7), false],
    [new Date(2026, 10, 30, 23, 59), false],
    [new Date(2026, 6, 15), false]
  ])("%s -> %s", ([date, expected], { expect }) => {
    expect(isHolidaySeason(date)).toBe(expected);
  });
});

describe("isHolidayForced", () => {
  it.for<[Date, boolean]>([
    [new Date(2026, 11, 22, 23, 59), false],
    [new Date(2026, 11, 23), true],
    [new Date(2026, 11, 26, 23, 59), true],
    [new Date(2026, 11, 27), false],
    [new Date(2027, 0, 1), false]
  ])("%s -> %s", ([date, expected], { expect }) => {
    expect(isHolidayForced(date)).toBe(expected);
  });
});
