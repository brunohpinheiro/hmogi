import vozPanico from "@/assets/voz-tela-de-panico.mp3";
import vozTeste from "@/assets/voz-teste-rapido.mp3";

export type TimerCfg = { minutes: number; sound: string; repeat: boolean; autoDelete?: boolean; autoStart?: boolean };

export const PANIC_DEFAULT: TimerCfg = { minutes: 20, sound: "bip", repeat: false, autoStart: true };
export type QuickPreset = TimerCfg & { id: string; label: string };
const qp = (label: string, minutes: number): QuickPreset => ({ id: `q-${label.toLowerCase().replace(/\W+/g, "-")}`, label, minutes, sound: "pulso", repeat: true, autoDelete: true });
export const QUICK_DEFAULTS: QuickPreset[] = [qp("Covid/Influenza", 15), qp("VSR", 15), qp("Dengue NS1", 15), qp("Streptococcus", 10)];
export const isNightHour = (d: Date) => d.getHours() >= 19 || d.getHours() < 6;
export const STAIN_DEFAULTS = [{ id: "leishman", name: "Leishman", timers: [
  { id: "leishman-secagem", label: "Secagem da lâmina", minutes: 5, sound: "bip", repeat: false },
  { id: "leishman-corante", label: "Corante", minutes: 3, sound: "bip", repeat: false },
  { id: "leishman-tampao", label: "Tampão", minutes: 5, sound: "bip", repeat: false },
] }];

type SoundDef = { label: string; notes: [number, number][]; type: OscillatorType; url?: string; dur?: number; page?: string };
export const SOUNDS: Record<string, SoundDef> = {
  voz_panico: { label: "Aviso por voz", type: "sine", notes: [], url: vozPanico, dur: 1.9, page: "/" },
  voz_teste: { label: "Aviso por voz", type: "sine", notes: [], url: vozTeste, dur: 1.7, page: "/testes-rapidos" },
  bip: { label: "Bipe hospitalar", type: "sine", notes: [[880, 0.15], [0, 0.1], [880, 0.15], [0, 0.1], [880, 0.15]] },
  sirene: { label: "Sirene", type: "sawtooth", notes: [[600, 0.3], [900, 0.3], [600, 0.3], [900, 0.3]] },
  campainha: { label: "Campainha", type: "triangle", notes: [[1046, 0.25], [784, 0.4]] },
  carrilhao: { label: "Carrilhão", type: "sine", notes: [[659, 0.3], [523, 0.3], [587, 0.3], [392, 0.6]] },
  pulso: { label: "Pulso grave", type: "sine", notes: [[440, 0.2], [0, 0.15], [440, 0.2], [0, 0.15], [440, 0.2]] },
  telefone: { label: "Telefone", type: "square", notes: [[480, 0.05], [620, 0.05], [480, 0.05], [620, 0.05], [480, 0.05], [620, 0.05], [0, 0.2], [480, 0.05], [620, 0.05], [480, 0.05], [620, 0.05]] },
  ascendente: { label: "Escala ascendente", type: "triangle", notes: [[523, 0.15], [659, 0.15], [784, 0.15], [1046, 0.3]] },
  suave: { label: "Toque suave", type: "sine", notes: [[392, 0.5], [523, 0.7]] },
  sonar: { label: "Sonar", type: "sine", notes: [[1400, 0.4], [0, 0.4], [1400, 0.4]] },
  alarme: { label: "Alarme digital", type: "square", notes: [[2000, 0.1], [0, 0.1], [2000, 0.1], [0, 0.1], [2000, 0.1], [0, 0.3], [2000, 0.1], [0, 0.1], [2000, 0.1]] },
  urgente: { label: "Alerta urgente", type: "square", notes: [[1200, 0.08], [0, 0.05], [1200, 0.08], [0, 0.05], [1200, 0.08], [0, 0.05], [1200, 0.08]] },
};

let ctx: AudioContext | null = null;

export function ensureAudio() {
  if (!ctx) {
    ctx = new AudioContext();
    // Silent oscillator keeps the audio context alive while the tab is in background
    const g = ctx.createGain(); g.gain.value = 0.0001;
    const o = ctx.createOscillator(); o.connect(g).connect(ctx.destination); o.start();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Sounds offered on a screen: synthesized ones plus that screen's own voice alert. */
export const soundsFor = (page?: string) => Object.entries(SOUNDS).filter(([, v]) => !v.page || v.page === page);

export function playSound(key: string) {
  const c = ensureAudio();
  const def = SOUNDS[key] ?? SOUNDS["bip"];
  if (!def) return 0;
  if (def.url) { void new Audio(def.url).play().catch(() => undefined); return (def.dur ?? 2) * 1000; }
  let t = c.currentTime + 0.02;
  for (const [f, d] of def.notes) {
    if (f > 0) {
      const o = c.createOscillator(); const g = c.createGain();
      o.type = def.type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.01);
      g.gain.linearRampToValueAtTime(0, t + d);
      o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.02);
    }
    t += d;
  }
  return (t - c.currentTime) * 1000;
}

export function askNotify() {
  if ("Notification" in window && Notification.permission === "default") void Notification.requestPermission();
}
export function notify(body: string, sticky: boolean) {
  if ("Notification" in window && Notification.permission === "granted") {
    new Notification("Núcleo Técnico Hospitalar", { body, requireInteraction: sticky });
  }
}

export function readCookie<T>(name: string, fallback: T): T {
  if (typeof document === "undefined") return fallback;
  const m = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  if (!m) return fallback;
  try { return JSON.parse(decodeURIComponent(m[1] ?? "")) as T; } catch { return fallback; }
}
export function writeCookie(name: string, v: unknown) {
  document.cookie = `${name}=${encodeURIComponent(JSON.stringify(v))}; max-age=31536000; path=/; SameSite=Lax`;
}

export function fmt(ms: number) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

export const uid = () => `t_${Math.random().toString(36).slice(2, 9)}`;

/** Synthesized creepy laugh ("ha-ha-ha" with descending pitch and vibrato). */
export function playLaugh() {
  const c = ensureAudio();
  let t = c.currentTime + 0.05;
  for (let i = 0; i < 9; i++) {
    const f = 260 - i * 14, d = 0.22;
    const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), bp = c.createBiquadFilter();
    o.type = "sawtooth"; o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + d);
    lfo.frequency.value = 7; lg.gain.value = 12; lfo.connect(lg).connect(o.frequency);
    bp.type = "bandpass"; bp.frequency.value = 900; bp.Q.value = 2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.4, t + 0.03); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(bp).connect(g).connect(c.destination);
    o.start(t); lfo.start(t); o.stop(t + d + 0.02); lfo.stop(t + d + 0.02);
    t += d + 0.06;
  }
  if (typeof window !== "undefined") {
    (window as unknown as { playLaugh?: typeof playLaugh }).playLaugh = playLaugh;
  }
  const o = c.createOscillator(), g = c.createGain();
  o.type = "sawtooth"; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(70, t + 1.2);
  g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.2);
  o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1.25);
}
/** Random laugh moment for a night: between 00:00 and 06:00 of the given day (rand in [0,1)). */
export function laughTimeFor(day: Date, rand: number): number {
  const d = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  return d.getTime() + Math.floor(rand * 6 * 3600000);
}
/** Laugh is due once its moment passed, still before 06:00 of that night. */
export const laughDue = (now: Date, at: number) => now.getTime() >= at && now.getHours() < 6;
export const nightLaughDue = (now: Date, at: number, enabled: boolean) => enabled && laughDue(now, at);
/** Quick-test names merged by repeated clicks: "Covid, Covid, VSR" becomes ["2 Covid", "VSR"]. */
export function groupNames(label: string): string[] {
  const counts = new Map<string, number>();
  for (const n of label.split(",").map((x) => x.trim()).filter(Boolean)) counts.set(n, (counts.get(n) ?? 0) + 1);
  return [...counts].map(([n, c]) => (c > 1 ? `${c} ${n}` : n));
}
