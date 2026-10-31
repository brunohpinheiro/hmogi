import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell, FlashBanner } from "@/components/AppShell";
import { useAlarmTimer } from "@/hooks/use-alarm-timer";
import { fmt, playSound, readCookie, SOUNDS, writeCookie, type TimerCfg } from "@/lib/alarm";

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

const DEFAULTS: TimerCfg = { minutes: 20, sound: "bip", repeat: false };
const COOKIE = "panico_cfg";

function Index() {
  const [s, setS] = useState<TimerCfg>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setS({ ...DEFAULTS, ...readCookie<Partial<TimerCfg>>(COOKIE, {}) }); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, s); }, [s, loaded]);

  const t = useAlarmTimer({ ...s, autoRestart: true, message: "Consulte a tela de pânico" });

  return (
    <AppShell subtitle="Resultados pânico">
      {t.flash && <FlashBanner text="Consulte a tela de pânico" />}
      <main className="mx-auto max-w-3xl space-y-4 px-6 py-8">
        <section className="relative overflow-hidden rounded-2xl border-2 border-accent/40 bg-card px-6 py-12 text-center shadow-2xl ring-4 ring-accent/10 sm:py-16">
          <div className="absolute inset-x-0 top-0 h-1.5 bg-gradient-to-r from-primary via-accent to-primary" />
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            {t.running ? "Próximo alerta em" : "Timer parado"}
          </p>
          <p className={`my-6 font-timer text-[5.5rem] font-bold leading-none tabular-nums tracking-tight text-primary sm:text-[10rem] ${t.ringing ? "animate-panic" : ""}`}>
            {fmt(t.remaining)}
          </p>
          <div className="mx-auto mb-10 h-3 max-w-lg overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${t.progress * 100}%` }} />
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {!t.running ? (
              <button onClick={t.start} className="rounded-md bg-primary px-12 py-4 text-lg font-semibold text-primary-foreground shadow-lg hover:opacity-90">Iniciar</button>
            ) : (
              <button onClick={t.stop} className="rounded-md border-2 px-12 py-4 text-lg font-semibold text-foreground hover:bg-muted">Parar</button>
            )}
            {t.ringing && (
              <button onClick={t.dismiss} className="animate-panic rounded-md bg-destructive px-10 py-4 text-lg font-semibold text-destructive-foreground">Dispensar alarme</button>
            )}
          </div>
        </section>

        <section className="rounded-lg border bg-card px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Intervalo (min)</span>
              <input type="number" min={1} max={720} value={s.minutes} disabled={t.running}
                onChange={(e) => setS({ ...s, minutes: Math.max(1, Number(e.target.value) || 1) })}
                className="mt-1 block w-20 rounded-md border bg-background px-2 py-1 text-sm disabled:opacity-60" />
            </label>
            <label className="block flex-1">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Som</span>
              <div className="mt-1 flex gap-1.5">
                <select value={s.sound} onChange={(e) => setS({ ...s, sound: e.target.value })} className="w-full rounded-md border bg-background px-2 py-1 text-sm">
                  {Object.entries(SOUNDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                <button type="button" onClick={() => playSound(s.sound)} className="rounded-md border px-2 text-sm hover:bg-muted">Ouvir</button>
              </div>
            </label>
            <label className="block flex-1">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Alarme</span>
              <select value={s.repeat ? "1" : "0"} onChange={(e) => setS({ ...s, repeat: e.target.value === "1" })} className="mt-1 block w-full rounded-md border bg-background px-2 py-1 text-sm">
                <option value="0">Tocar apenas uma vez</option>
                <option value="1">Tocar até ser dispensado</option>
              </select>
            </label>
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">O timer continua em segundo plano enquanto esta aba estiver aberta.</p>
        </section>
      </main>
    </AppShell>
  );
}
