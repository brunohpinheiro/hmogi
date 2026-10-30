import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import logo from "@/assets/logo.png.asset.json";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Hospital Ipiranga (Mogi das Cruzes) — Resultados pânico" },
      { name: "description", content: "Timer de alerta periódico para consultar a tela de resultados pânico." },
      { property: "og:title", content: "Hospital Ipiranga — Resultados pânico" },
      { property: "og:description", content: "Timer de alerta periódico para consultar a tela de resultados pânico." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

type Settings = { minutes: number; sound: string; repeat: boolean; dark: boolean };
const DEFAULTS: Settings = { minutes: 20, sound: "bip", repeat: false, dark: false };
const COOKIE = "panico_cfg";

const SOUNDS: Record<string, { label: string; notes: [number, number][]; type: OscillatorType }> = {
  bip: { label: "Bipe hospitalar", type: "sine", notes: [[880, 0.15], [0, 0.1], [880, 0.15], [0, 0.1], [880, 0.15]] },
  sirene: { label: "Sirene", type: "sawtooth", notes: [[600, 0.3], [900, 0.3], [600, 0.3], [900, 0.3]] },
  campainha: { label: "Campainha", type: "triangle", notes: [[1046, 0.25], [784, 0.4]] },
  carrilhao: { label: "Carrilhão", type: "sine", notes: [[659, 0.3], [523, 0.3], [587, 0.3], [392, 0.6]] },
  urgente: { label: "Alerta urgente", type: "square", notes: [[1200, 0.08], [0, 0.05], [1200, 0.08], [0, 0.05], [1200, 0.08], [0, 0.05], [1200, 0.08]] },
};

function readCookie(): Settings {
  if (typeof document === "undefined") return DEFAULTS;
  const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE}=([^;]*)`));
  if (!m) return DEFAULTS;
  try { return { ...DEFAULTS, ...JSON.parse(decodeURIComponent(m[1] ?? "")) }; } catch { return DEFAULTS; }
}
function writeCookie(s: Settings) {
  document.cookie = `${COOKIE}=${encodeURIComponent(JSON.stringify(s))}; max-age=31536000; path=/; SameSite=Lax`;
}

function fmt(ms: number) {
  const t = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
}

function Index() {
  const [s, setS] = useState<Settings>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [ringing, setRinging] = useState(false);
  const [banner, setBanner] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const loopRef = useRef<number | null>(null);
  const keepRef = useRef<OscillatorNode | null>(null);

  useEffect(() => { setS(readCookie()); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(s); }, [s, loaded]);
  useEffect(() => { document.documentElement.classList.toggle("dark", s.dark); }, [s.dark]);

  const ensureAudio = () => {
    if (!ctxRef.current) {
      ctxRef.current = new AudioContext();
      // Silent oscillator keeps the audio context alive while the tab is in background
      const g = ctxRef.current.createGain(); g.gain.value = 0.0001;
      const o = ctxRef.current.createOscillator(); o.connect(g).connect(ctxRef.current.destination); o.start();
      keepRef.current = o;
    }
    if (ctxRef.current.state === "suspended") ctxRef.current.resume();
    return ctxRef.current;
  };

  const playOnce = useCallback((key: string) => {
    const ctx = ensureAudio();
    const def = SOUNDS[key] ?? SOUNDS["bip"]!;
    let t = ctx.currentTime + 0.02;
    for (const [f, d] of def.notes) {
      if (f > 0) {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = def.type; o.frequency.value = f;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.01);
        g.gain.linearRampToValueAtTime(0, t + d);
        o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d + 0.02);
      }
      t += d;
    }
    return (t - ctx.currentTime) * 1000;
  }, []);

  const stopRinging = () => {
    if (loopRef.current) clearInterval(loopRef.current);
    loopRef.current = null; setRinging(false);
  };

  const fire = useCallback(() => {
    setBanner(true);
    setTimeout(() => setBanner(false), 8000);
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("Hospital Ipiranga", { body: "Consulte a tela de pânico", requireInteraction: s.repeat });
    }
    const dur = playOnce(s.sound);
    if (s.repeat) {
      setRinging(true);
      loopRef.current = window.setInterval(() => playOnce(s.sound), dur + 700);
    }
    setEndAt(Date.now() + s.minutes * 60000);
  }, [s, playOnce]);

  // Timestamp-based tick: stays accurate even when the browser throttles background tabs
  useEffect(() => {
    if (endAt === null) return;
    const id = setInterval(() => {
      const n = Date.now(); setNow(n);
      if (n >= endAt) fire();
    }, 500);
    return () => clearInterval(id);
  }, [endAt, fire]);

  const start = () => {
    ensureAudio();
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    setEndAt(Date.now() + s.minutes * 60000); setNow(Date.now());
  };
  const stop = () => { setEndAt(null); stopRinging(); };

  const remaining = endAt ? endAt - now : s.minutes * 60000;
  const progress = endAt ? 1 - remaining / (s.minutes * 60000) : 0;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-4">
            <img src={logo.url} alt="Alliança" className="h-12 w-auto dark:brightness-0 dark:invert" />
            <div className="border-l pl-4">
              <h1 className="font-serif text-lg font-bold text-primary sm:text-xl">Hospital Ipiranga (Mogi das Cruzes)</h1>
              <p className="text-sm uppercase tracking-widest text-muted-foreground">Resultados pânico</p>
            </div>
          </div>
          <button
            onClick={() => setS({ ...s, dark: !s.dark })}
            className="rounded-md border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            aria-label="Alternar modo noturno"
          >
            {s.dark ? "☀ Modo diurno" : "☾ Modo noturno"}
          </button>
        </div>
      </header>

      {banner && (
        <div className="fixed inset-x-0 top-24 z-50 flex justify-center px-4">
          <div className="animate-panic rounded-lg bg-destructive px-10 py-6 text-center font-serif text-2xl font-bold text-destructive-foreground shadow-2xl sm:text-4xl">
            Consulte a tela de pânico
          </div>
        </div>
      )}

      <main className="mx-auto max-w-3xl space-y-4 px-6 py-8">
        <section className="relative overflow-hidden rounded-xl border bg-card p-10 text-center shadow-xl ring-1 ring-primary/10 sm:p-14">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />
          <p className="text-xs uppercase tracking-widest text-muted-foreground">
            {endAt ? "Próximo alerta em" : "Timer parado"}
          </p>
          <p className="my-5 font-timer text-8xl font-bold tabular-nums tracking-tight text-primary sm:text-9xl">{fmt(remaining)}</p>
          <div className="mx-auto mb-8 h-2 max-w-md overflow-hidden rounded-full bg-secondary">
            <div className="h-full bg-accent transition-all" style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {!endAt ? (
              <button onClick={start} className="rounded-md bg-primary px-10 py-4 text-lg font-semibold text-primary-foreground hover:opacity-90">Iniciar</button>
            ) : (
              <button onClick={stop} className="rounded-md border px-10 py-4 text-lg font-semibold text-foreground hover:bg-muted">Parar</button>
            )}
            {ringing && (
              <button onClick={stopRinging} className="animate-panic rounded-md bg-destructive px-10 py-4 text-lg font-semibold text-destructive-foreground">Dispensar alarme</button>
            )}
          </div>
        </section>

        <section className="rounded-lg border bg-card p-5 shadow-sm">
          <h2 className="mb-3 font-serif text-base font-bold text-primary">Configurações</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Intervalo (minutos)</span>
              <input
                type="number" min={1} max={720} value={s.minutes} disabled={!!endAt}
                onChange={(e) => setS({ ...s, minutes: Math.max(1, Number(e.target.value) || 1) })}
                className="mt-1.5 w-full rounded-md border bg-background px-3 py-1.5 text-sm disabled:opacity-60"
              />
            </label>
            <label className="block">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Som do alarme</span>
              <div className="mt-1.5 flex gap-2">
                <select
                  value={s.sound} onChange={(e) => setS({ ...s, sound: e.target.value })}
                  className="w-full rounded-md border bg-background px-3 py-1.5 text-sm"
                >
                  {Object.entries(SOUNDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button type="button" onClick={() => playOnce(s.sound)} className="rounded-md border px-3 text-sm hover:bg-muted">Ouvir</button>
              </div>
            </label>
            <fieldset className="sm:col-span-2">
              <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Comportamento do alarme</span>
              <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
                {[{ v: false, l: "Tocar apenas uma vez" }, { v: true, l: "Tocar até ser dispensado" }].map((o) => (
                  <label key={String(o.v)} className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-1.5 text-sm ${s.repeat === o.v ? "border-accent bg-secondary" : ""}`}>
                    <input type="radio" checked={s.repeat === o.v} onChange={() => setS({ ...s, repeat: o.v })} className="accent-primary" />
                    {o.l}
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <p className="mt-3 text-[11px] text-muted-foreground">
            O timer continua em segundo plano enquanto esta aba estiver aberta. Permita notificações para ser avisado em outras janelas.
          </p>
        </section>
      </main>
    </div>
  );
}
