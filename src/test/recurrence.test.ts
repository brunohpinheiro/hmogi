import { describe, expect, it } from "vitest";
import { afterFire, nextDate, occursOn, type Task } from "@/lib/tasks";
const base: Task = { id: "r", desc: "Revisar", date: "2026-01-31", time: "08:00", sound: "bip", notify: false, done: false, fired: false };
describe("Task recurrence", () => {
  it("repeats daily on the following day", () => expect(nextDate({ ...base, repeat: "daily" }, base.date)).toBe("2026-02-01"));
  it("repeats weekly after seven days", () => expect(nextDate({ ...base, repeat: "weekly" }, base.date)).toBe("2026-02-07"));
  it("keeps monthly day after a short month", () => {
    const feb = afterFire({ ...base, repeat: "monthly" }, new Date("2026-01-31T08:01").getTime());
    expect(feb.date).toBe("2026-02-28");
    expect(occursOn(feb, "2026-02-28")).toBe(true);
    expect(nextDate(feb, feb.date)).toBe("2026-03-31");
  });
  it("appears only on chosen calendar days and advances to the next", () => {
    const t = { ...base, repeat: "days" as const, days: ["2026-01-31", "2026-02-03"] };
    expect(occursOn(t, "2026-02-01")).toBe(false);
    expect(occursOn(t, "2026-02-03")).toBe(true);
    expect(nextDate(t, t.date)).toBe("2026-02-03");
  });
});