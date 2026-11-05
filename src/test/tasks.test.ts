import { describe, expect, it } from "vitest";

import { editTask, isDue, type Task } from "@/lib/tasks";

const task = (p: Partial<Task> = {}): Task => ({
  id: "t1",
  desc: "Conferir cultura",
  date: "2026-11-05",
  time: "08:00",
  notify: true,
  sound: "bip",
  done: false,
  fired: false,
  ...p,
});

describe("Editing tasks", () => {
  it("keeps the same task and updates its fields", () => {
    const t = editTask([task()], "t1", { desc: "  Conferir hemocultura  ", date: "2026-11-06", time: "10:30", notify: false, sound: "sirene" })[0]!;
    expect(t).toMatchObject({ id: "t1", desc: "Conferir hemocultura", date: "2026-11-06", time: "10:30", notify: false, sound: "sirene" });
  });

  it("leaves the other tasks untouched", () => {
    const list = [task(), task({ id: "t2", desc: "Lavar material" })];
    const next = editTask(list, "t1", { desc: "Mudou", date: "2026-11-06", time: "10:30", notify: true, sound: "bip" });
    expect(next[1]).toEqual(list[1]);
    expect(next).toHaveLength(2);
  });

  it("lets the alarm sound again after the day or time changes", () => {
    const fired = task({ fired: true });
    const moved = editTask([fired], "t1", { desc: fired.desc, date: "2026-11-06", time: "10:30", notify: true, sound: "bip" })[0]!;
    expect(moved.fired).toBe(false);
    expect(isDue(moved, new Date("2026-11-06T10:35").getTime())).toBe(true);
  });

  it("keeps the already-fired flag when only the description changes", () => {
    const fired = task({ fired: true });
    const same = editTask([fired], "t1", { desc: "Só o texto", date: fired.date, time: fired.time, notify: true, sound: "bip" })[0]!;
    expect(same.fired).toBe(true);
  });

  it("preserves the done flag while editing", () => {
    const t = editTask([task({ done: true })], "t1", { desc: "Revisar laudo", date: "2026-11-07", time: "07:00", notify: true, sound: "bip" })[0]!;
    expect(t.done).toBe(true);
  });
});
