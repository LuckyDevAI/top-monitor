import { describe, expect, it } from "vitest";
import { isoWeek, monthDays } from "@/lib/month-calendar";
import { getModuleDimensions } from "@/lib/window-geometry";
describe("monthly calendar", () => {
 it("shows ISO week 51 on Saturday 19 December 2026", () => expect(isoWeek(new Date(2026, 11, 19))).toBe(51));
 it("handles the ISO week belonging to the previous year", () => expect(isoWeek(new Date(2021, 0, 1))).toBe(53));
 it("starts every monthly grid on Monday with 42 consecutive days", () => {
  const days = monthDays(new Date(2026, 11, 19));
  expect(days).toHaveLength(42); expect(days[0]?.getDay()).toBe(1);
  expect(days.some(date => date.getMonth() === 11 && date.getDate() === 19)).toBe(true);
 });
 it("keeps the dedicated calendar a 100 pixel square", () => expect(getModuleDimensions("monthCalendar")).toEqual({ width: 100, height: 100 }));
});