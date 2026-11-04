// App-wide timer engine: lives outside React so timers keep running while switching screens.
import { useEffect, useSyncExternalStore } from "react";
import { askNotify, ensureAudio, notify, playSound, uid, type QuickPreset, type TimerCfg } from "@/lib/alarm";

export type Entry = TimerCfg & {
  id: string; label: string; page: string; autoRestart?: boolean; message?: string;
  endAt: number | null; pausedLeft: number | null; startedAt: number | null; done: boolean; ringing: boolean;
};
type State = { now: number; timers: Record<string, Entry>; flash: string | null };
export type Init = Pick<Entry, "label" | "page" | "minutes" | "sound" | "repeat"> & { autoDelete?: boolean; autoRestart?: boolean; message?: string };

let state: State = { now: Date.now(), timers: {}, flash: null };
const SERVER: State = { now: 0, timers: {}, flash: null };
const subs = new Set<() => void>();
const loops = new Map<string, number>();
let tick: ReturnType<typeof setInterval> | null = null;
let flashT: ReturnType<typeof setTimeout> | null = null;

const emit = () => subs.forEach((f) => f());
const set = (p: Partial<State>) => { state = { ...state, ...p }; emit(); };
const patch = (id: string, p: Partial<Entry>) => {
  const e = state.timers[id]; if (!e) return;
  set({ timers: { ...state.timers, [id]: { ...e, ...p } } });
};
export const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const getState = () => state;

export const remainingOf = (e: Entry, now: number) =>
  e.endAt !== null ? Math.max(0, e.endAt - now) : e.pausedLeft ?? (e.done ? 0 : e.minutes * 60000);
export const isActive = (e: Entry) => e.endAt !== null || e.pausedLeft !== null || e.ringing;
export const isPristine = (e: Entry) => e.endAt === null && e.pausedLeft === null && !e.done;

function stopLoop(id: string) { const l = loops.get(id); if (l !== undefined) clearInterval(l); loops.delete(id); }

function fire(e: Entry, now: number) {
  const text = e.message ?? `Tempo esgotado: ${e.label}`;
  set({ flash: text });
  if (flashT) clearTimeout(flashT);
  flashT = setTimeout(() => set({ flash: null }), 8000);
  notify(text, e.repeat);
  const d = playSound(e.sound);
  let ringing = false;
  if (e.repeat) { stopLoop(e.id); ringing = true; loops.set(e.id, window.setInterval(() => playSound(e.sound), d + 700)); }
  if (e.autoDelete && !e.repeat && !e.autoRestart) { remove(e.id); return; }
  if (e.autoRestart) patch(e.id, { endAt: now + e.minutes * 60000, startedAt: now, ringing });
  else patch(e.id, { endAt: null, pausedLeft: null, done: true, ringing });
}

function ensureTick() {
  if (tick) return;
  tick = setInterval(() => {
    const now = Date.now();
    const running = Object.values(state.timers).filter((e) => e.endAt !== null);
    if (!running.length) { clearInterval(tick!); tick = null; }
    set({ now });
    for (const e of running) if (e.endAt !== null && now >= e.endAt) fire(e, now);
  }, 500);
}

export function ensure(id: string, init: Init) {
  const e = state.timers[id];
  if (!e) {
    set({ timers: { ...state.timers, [id]: { ...init, id, endAt: null, pausedLeft: null, startedAt: null, done: false, ringing: false } } });
    return;
  }
  const keys = Object.keys(init) as (keyof Init)[];
  if (keys.some((k) => e[k] !== init[k])) patch(id, init);
}
export const update = (id: string, p: Partial<Init>) => patch(id, p);

export function start(id: string) {
  const e = state.timers[id]; if (!e) return;
  stopLoop(id); ensureAudio(); askNotify();
  const now = Date.now();
  patch(id, { endAt: now + e.minutes * 60000, startedAt: now, pausedLeft: null, done: false, ringing: false });
  set({ now }); ensureTick();
}
export function pause(id: string) {
  const e = state.timers[id]; if (!e || e.endAt === null) return;
  patch(id, { pausedLeft: Math.max(0, e.endAt - Date.now()), endAt: null });
}
export function resume(id: string) {
  const e = state.timers[id]; if (!e || e.pausedLeft === null) return;
  const now = Date.now();
  patch(id, { endAt: now + e.pausedLeft, pausedLeft: null });
  set({ now }); ensureTick();
}
/** Dismiss returns the timer to its original waiting state (full time, not started), or deletes it when configured. */
export function dismiss(id: string) {
  stopLoop(id);
  const e = state.timers[id]; if (!e) return;
  if (e.autoDelete) { remove(id); return; }
  patch(id, { endAt: null, pausedLeft: null, startedAt: null, done: false, ringing: false });
}
export function stop(id: string) { stopLoop(id); patch(id, { endAt: null, pausedLeft: null, startedAt: null, done: false, ringing: false }); }
export function remove(id: string) {
  stopLoop(id);
  const { [id]: _, ...rest } = state.timers;
  set({ timers: rest });
  removeSubs.forEach((f) => f(id));
}
const removeSubs = new Set<(id: string) => void>();
export const onRemove = (f: (id: string) => void) => { removeSubs.add(f); return () => { removeSubs.delete(f); }; };
export function removePage(page: string) { Object.values(state.timers).filter((e) => e.page === page).forEach((e) => remove(e.id)); }

/** Quick button click: joins a same-length timer started at most 1 minute ago, otherwise starts a new one. */
export function spawnQuick(p: QuickPreset, page: string) {
  const now = Date.now();
  const twin = Object.values(state.timers).find((e) => e.page === page && e.minutes === p.minutes && e.endAt !== null && e.startedAt !== null && now - e.startedAt <= 60000);
  if (twin) { patch(twin.id, { label: `${twin.label}, ${p.label}` }); return twin.id; }
  const id = uid();
  ensure(id, { label: p.label, page, minutes: p.minutes, sound: p.sound, repeat: p.repeat });
  start(id);
  return id;
}

export const useTimers = () => useSyncExternalStore(subscribe, getState, () => SERVER);

export function useTimer(id: string, init: Init) {
  const s = useTimers();
  useEffect(() => { ensure(id, init); }, [id, init.label, init.page, init.minutes, init.sound, init.repeat, init.autoRestart, init.message, init.autoDelete]); // eslint-disable-line react-hooks/exhaustive-deps
  const e: Entry = s.timers[id] ?? { ...init, id, endAt: null, pausedLeft: null, startedAt: null, done: false, ringing: false };
  const total = e.minutes * 60000, remaining = remainingOf(e, s.now || Date.now());
  return {
    e, remaining, total, progress: e.done ? 1 : 1 - remaining / total,
    running: e.endAt !== null, paused: e.pausedLeft !== null, pristine: isPristine(e),
    start: () => start(id), pause: () => pause(id), resume: () => resume(id), stop: () => stop(id), dismiss: () => dismiss(id),
  };
}
