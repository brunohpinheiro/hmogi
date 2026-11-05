import { useEffect } from "react";
import { notify, playSound, readCookie, writeCookie } from "@/lib/alarm";

export type Task = { id: string; desc: string; date: string; time: string; notify: boolean; sound: string; done: boolean; fired: boolean };
const KEY = "panico_tarefas";
const EVT = "tarefas-change";

export const loadTasks = () => readCookie<Task[]>(KEY, []);
export function saveTasks(t: Task[]) { writeCookie(KEY, t); window.dispatchEvent(new Event(EVT)); }
export const onTasksChange = (f: () => void) => { window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); };

export const dueAt = (t: Task) => new Date(`${t.date}T${t.time || "00:00"}`).getTime();
export const isDue = (t: Task, now: number) => !t.done && !t.fired && !!t.date && dueAt(t) <= now;

export type TaskPatch = Pick<Task, "desc" | "date" | "time" | "notify" | "sound">;

/** Updates an existing task in place. A new day or time clears `fired` so the alarm can sound again. */
export function editTask(list: Task[], id: string, p: TaskPatch): Task[] {
  return list.map((t) => {
    if (t.id !== id) return t;
    const next: Task = { ...t, ...p, desc: p.desc.trim() };
    return { ...next, fired: next.date === t.date && next.time === t.time ? t.fired : false };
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
        return { ...t, fired: true };
      }));
    };
    check();
    const id = setInterval(check, 15000);
    return () => clearInterval(id);
  }, []);
}
