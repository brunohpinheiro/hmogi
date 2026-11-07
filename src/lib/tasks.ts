import { useEffect } from "react";
import { notify, playSound, readCookie, writeCookie } from "@/lib/alarm";

export type Repeat = "none" | "daily" | "weekly" | "monthly" | "days";
export type Task = { id: string; desc: string; date: string; time: string; notify: boolean; sound: string; done: boolean; fired: boolean; repeat?: Repeat; days?: string[]; anchor?: string };
export const REPEAT_LABELS: Record<Repeat, string> = { none: "Não repetir", daily: "Diariamente", weekly: "Semanalmente", monthly: "Mensalmente", days: "Dias escolhidos" };

const pad = (n: number) => String(n).padStart(2, "0");
const key = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = (k: string) => new Date(`${k}T00:00`);

/** Whether a task appears on a given day (YYYY-MM-DD), counting its repetitions. */
export function occursOn(t: Task, day: string): boolean {
  const r = t.repeat ?? "none";
  if (r === "days") return (t.days ?? []).includes(day);
  if (!t.date) return false;
  if (r === "none") return t.date === day;
  if (day < t.date) return false;
  const a = parse(t.anchor ?? t.date), b = parse(day);
  if (r === "daily") return true;
  if (r === "weekly") return a.getDay() === b.getDay();
  return Math.min(a.getDate(), new Date(b.getFullYear(), b.getMonth() + 1, 0).getDate()) === b.getDate();
}

/** Next occurrence date after `from` (YYYY-MM-DD), or null when the task does not repeat any more. */
export function nextDate(t: Task, from: string): string | null {
  const r = t.repeat ?? "none";
  if (r === "none") return null;
  if (r === "days") return [...(t.days ?? [])].sort().find((d) => d > from) ?? null;
  const d = parse(from);
  if (r === "daily") d.setDate(d.getDate() + 1);
  else if (r === "weekly") d.setDate(d.getDate() + 7);
  else { const day = parse(t.anchor ?? t.date).getDate(); d.setDate(1); d.setMonth(d.getMonth() + 1); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); }
  return key(d);
}

/** After an alarm: repeating tasks move to their next occurrence still in the future; others are marked as fired. */
export function afterFire(t: Task, now: number): Task {
  let date: string | null = t.date;
  do { date = date ? nextDate(t, date) : null; } while (date && new Date(`${date}T${t.time || "00:00"}`).getTime() <= now);
  return date ? { ...t, anchor: t.anchor ?? t.date, date, fired: false } : { ...t, fired: true };
}
const KEY = "panico_tarefas";
const EVT = "tarefas-change";

export const loadTasks = () => readCookie<Task[]>(KEY, []);
export function saveTasks(t: Task[]) { writeCookie(KEY, t); window.dispatchEvent(new Event(EVT)); }
export const onTasksChange = (f: () => void) => { window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); };

export const dueAt = (t: Task) => new Date(`${t.date}T${t.time || "00:00"}`).getTime();
export const isDue = (t: Task, now: number) => !t.done && !t.fired && !!t.date && dueAt(t) <= now;

export type TaskPatch = Pick<Task, "desc" | "date" | "time" | "notify" | "sound"> & Partial<Pick<Task, "repeat" | "days">>;

/** Updates an existing task in place. A new day or time clears `fired` so the alarm can sound again. */
export function editTask(list: Task[], id: string, p: TaskPatch): Task[] {
  return list.map((t) => {
    if (t.id !== id) return t;
    const next: Task = { ...t, ...p, desc: p.desc.trim() };
    const changed = next.date !== t.date || next.time !== t.time || next.repeat !== t.repeat || JSON.stringify(next.days) !== JSON.stringify(t.days);
    return { ...next, anchor: next.date !== t.date ? next.date : t.anchor ?? t.date, fired: changed ? false : t.fired };
  });
}

/** Checks for due tasks from any screen and alerts with sound and browser notification. */
export function useTaskWatcher() {
  useEffect(() => {
    const check = () => {
      const list = loadTasks(), now = Date.now();
      if (!list.some((t) => isDue(t, now))) return;
      saveTasks(list.map((t) => {
        if (!isDue(t, now)) return t;
        if (t.sound) playSound(t.sound);
        if (t.notify) notify(`Tarefa: ${t.desc}`, true);
        return afterFire(t, now);
      }));
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, []);
}
