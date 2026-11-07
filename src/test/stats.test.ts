import { describe, expect, it } from "vitest";
import { byName, byWeekday } from "@/lib/stats";
describe("Dismissed timer statistics", () => {
  it("counts each merged name and its full duration", () => {
    expect(byName([{ label: "Covid, VSR", minutes: 15, page: "/testes-rapidos", at: 0 }])).toEqual([{ name: "Covid", count: 1, minutes: 15 }, { name: "VSR", count: 1, minutes: 15 }]);
  });
  it("counts both names on the dismissal weekday", () => {
    expect(byWeekday([{ label: "Covid, VSR", minutes: 15, page: "/testes-rapidos", at: new Date(2026, 10, 6, 10).getTime() }])[5]?.count).toBe(2);
  });
});