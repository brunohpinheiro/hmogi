// @refresh reset
// Remount after preview edits: custom timer hooks can change their hook signature.
import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { TimerEndTime } from "@/components/TimerEndTime";
import { Button } from "@/components/ui/button";
import { panicInit, useTimer } from "@/lib/timer-store";
import { fmt, PANIC_DEFAULT, playSound, readCookie, soundsFor, writeCookie, type TimerCfg } from "@/lib/alarm";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Núcleo Técnico Hospitalar — Resultados pânico" },
      { name: "description", content: "Timer de alerta periódico para consultar a tela de resultados pânico." },
      { property: "og:title", content: "Núcleo Técnico Hospitalar — Resultados pânico" },
      { property: "og:description", content: "Timer de alerta periódico para consultar a tela de resultados pânico." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

const DEFAULTS = PANIC_DEFAULT;
const COOKIE = "panico_cfg";

function Index() {
  const [s, setS] = useState<TimerCfg>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [laughEnabled, setLaughEnabled] = useState(true);
  useEffect(() => { setS({ ...DEFAULTS, ...readCookie<Partial<TimerCfg>>(COOKIE, {}) }); setLaughEnabled(readCookie("night_laugh_enabled", true)); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, s); }, [s, loaded]);

  const t = useTimer("panic", panicInit(s));

  return (
    <AppShell>
      <main className="mx-auto max-w-3xl space-y-4 px-6 py-8">
        <section className="relative overflow-hidden rounded-2xl border-2 border-accent/40 bg-card px-6 py-12 text-center shadow-2xl ring-4 ring-accent/10 sm:py-16">
          <div className="absolute inset-x-0 top-0 h-2.5 animate-bar-pulse bg-accent" />
          <p className="text-sm font-semibold uppercase tracking-[0.3em] text-muted-foreground">
            {t.running ? "Próximo alerta em" : t.paused ? "Timer pausado" : "Timer parado"}
          </p>
          <p className={`my-6 font-panic-timer text-7xl font-normal leading-none tabular-nums text-primary sm:text-[10rem] `}>
            {fmt(t.remaining)}
          </p>
          <TimerEndTime endAt={t.e.endAt} className="mb-4 block text-sm" />
          <div className="mx-auto mb-10 h-3 max-w-lg overflow-hidden rounded-full bg-secondary">
            <div className="h-full rounded-full bg-accent transition-all" style={{ width: `${t.progress * 100}%` }} />
          </div>
          <div className="flex flex-wrap justify-center gap-3">
            {t.e.ringing ? null : t.paused ? (
              <Button onClick={t.resume} className="h-auto px-12 py-4 text-lg font-semibold">Continuar</Button>
            ) : !t.running ? (
              <Button onClick={t.start} className="h-auto px-12 py-4 text-lg font-semibold">Iniciar</Button>
            ) : (
              <Button variant="outline" onClick={t.stop} className="h-auto border-2 px-12 py-4 text-lg font-semibold">Parar</Button>
            )}
            {t.e.ringing && (
              <Button variant="destructive" onClick={t.dismiss} className="h-auto px-6 py-4 text-lg font-semibold sm:px-10">Dispensar alarme</Button>
            )}
          </div>
        </section>

        <section className="rounded-lg border bg-card px-4 py-3 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <label className="block">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Intervalo (min)</span>
              <input type="number" min={1} max={720} value={s.minutes} disabled={t.running || t.paused}
                onChange={(e) => setS({ ...s, minutes: Math.max(1, Number(e.target.value) || 1) })}
                className="mt-1 block w-20 rounded-md border bg-background px-2 py-1 text-sm disabled:opacity-60" />
            </label>
            <label className="block min-w-40 flex-1">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Som</span>
              <div className="mt-1 flex gap-1.5">
                <select value={s.sound} onChange={(e) => setS({ ...s, sound: e.target.value })} className="w-full rounded-md border bg-background px-2 py-1 text-sm">
                  {soundsFor("/").map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
                 <Button variant="outline" size="sm" type="button" onClick={() => playSound(s.sound)} className="h-auto px-2">Ouvir</Button>
              </div>
            </label>
            <label className="block min-w-48 flex-1">
              <span className="text-[10px] font-medium uppercase tracking-wide text-muted-foreground">Alarme</span>
              <select value={s.repeat ? "1" : "0"} onChange={(e) => setS({ ...s, repeat: e.target.value === "1" })} className="mt-1 block w-full rounded-md border bg-background px-2 py-1 text-sm">
                <option value="0">Tocar apenas uma vez</option>
                <option value="1">Tocar até ser dispensado</option>
              </select>
            </label>
          </div>
          <label className="mt-3 flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.autoStart !== false} onChange={(e) => setS({ ...s, autoStart: e.target.checked })} />
            Iniciar ao abrir o site
          </label>
          <details className="mt-3 text-xs text-muted-foreground">
            <summary className="w-fit cursor-pointer">Opções adicionais</summary>
            <label className="mt-2 flex items-center gap-2">
              <input type="checkbox" checked={laughEnabled} onChange={(e) => { setLaughEnabled(e.target.checked); writeCookie("night_laugh_enabled", e.target.checked); }} />
              Risada noturna
            </label>
          </details>
          <p className="mt-2 text-[11px] text-muted-foreground">O timer continua em segundo plano enquanto esta aba estiver aberta.</p>
        </section>
      </main>
    </AppShell>
  );
}
