// Finished-timer history (browser localStorage) and pure aggregations for the statistics screen.
export type StatEvent = { label: string; minutes: number; page: string; at: number };
const KEY = "ntm_stats";
const MAX = 3000;

export function loadStats(): StatEvent[] {
  if (typeof localStorage === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(KEY) ?? "[]") as StatEvent[]; } catch { return []; }
}
export function recordStat(e: StatEvent) {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(KEY, JSON.stringify([...loadStats(), e].slice(-MAX)));
}
export const clearStats = () => localStorage.removeItem(KEY);

/** Merged quick timers ("HIV, Sífilis") count once for each name. */
export const namesOf = (label: string) => label.split(",").map((s) => s.trim()).filter(Boolean);

export type NameStat = { name: string; count: number; minutes: number };
export function byName(ev: StatEvent[]): NameStat[] {
  const m = new Map<string, NameStat>();
  for (const e of ev) for (const name of namesOf(e.label)) {
    const s = m.get(name) ?? { name, count: 0, minutes: 0 };
    s.count += 1; s.minutes += e.minutes; m.set(name, s);
  }
  return [...m.values()].sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}
export const WEEKDAYS = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
export function byWeekday(ev: StatEvent[]) {
  const c = WEEKDAYS.map((d) => ({ day: d, count: 0 }));
  for (const e of ev) { const row = c[new Date(e.at).getDay()]; if (row) row.count += namesOf(e.label).length; }
  return c;
}
export function byHour(ev: StatEvent[]) {
  const c = Array.from({ length: 24 }, (_, h) => ({ hour: `${h}h`, count: 0 }));
  for (const e of ev) { const row = c[new Date(e.at).getHours()]; if (row) row.count += namesOf(e.label).length; }
  return c;
}
