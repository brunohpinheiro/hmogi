// @refresh reset
import { useCallback, useEffect, useRef, useState } from "react";
import { askNotify, ensureAudio, notify, playSound, type TimerCfg } from "@/lib/alarm";

export function useAlarmTimer(cfg: TimerCfg & { autoRestart?: boolean; message: string }) {
  const { minutes, sound, repeat, autoRestart, message } = cfg;
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [ringing, setRinging] = useState(false);
  const [flash, setFlash] = useState(false);
  const [done, setDone] = useState(false);
  const loop = useRef<number | null>(null);
  const flashTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (loop.current) clearInterval(loop.current);
    loop.current = null; setRinging(false);
  }, []);

  const fire = useCallback(() => {
    setFlash(true);
    if (flashTimeout.current !== null) clearTimeout(flashTimeout.current);
    flashTimeout.current = setTimeout(() => setFlash(false), 8000);
    notify(message, repeat);
    const d = playSound(sound);
    if (repeat) {
      if (loop.current) clearInterval(loop.current);
      setRinging(true);
      loop.current = window.setInterval(() => playSound(sound), d + 700);
    }
    if (autoRestart) setEndAt(Date.now() + minutes * 60000);
    else { setEndAt(null); setDone(true); }
  }, [message, repeat, sound, autoRestart, minutes]);

  // Timestamp-based tick: stays accurate even when the browser throttles background tabs
  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => {
      const n = Date.now(); setNow(n);
      if (n >= endAt) fire();
    }, 500);
    return () => clearInterval(id);
  }, [endAt, fire]);

  useEffect(() => () => {
    if (loop.current !== null) clearInterval(loop.current);
    if (flashTimeout.current !== null) clearTimeout(flashTimeout.current);
  }, []);

  const start = () => {
    dismiss(); ensureAudio(); askNotify(); setDone(false);
    setEndAt(Date.now() + minutes * 60000); setNow(Date.now());
  };
  const stop = () => { setEndAt(null); setDone(false); setFlash(false); dismiss(); };

  const total = minutes * 60000;
  const remaining = endAt ? endAt - now : done ? 0 : total;
  const progress = endAt ? 1 - remaining / total : done ? 1 : 0;
  return { running: endAt !== null, remaining, progress, ringing, flash, done, start, stop, dismiss };
}
