import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ClockTimer } from "@/components/ClockTimer";
import { Button } from "@/components/ui/button";
import { onRemove, remove as removeTimer } from "@/lib/timer-store";
import { readCookie, STAIN_DEFAULTS, uid, writeCookie, type TimerCfg } from "@/lib/alarm";

export const Route = createFileRoute("/corantes")({
  head: () => ({
    meta: [
      { title: "Corantes — Núcleo Técnico Hospitalar" },
      { name: "description", content: "Timers de coloração organizados por seções, como Leishman." },
      { property: "og:title", content: "Corantes — Núcleo Técnico Hospitalar" },
      { property: "og:description", content: "Timers de coloração organizados por seções, como Leishman." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type T = TimerCfg & { id: string; label: string };
type Section = { id: string; name: string; timers: T[]; chain?: boolean };
const t = (label: string, minutes: number): T => ({ id: uid(), label, minutes, sound: "bip", repeat: false });
const DEFAULTS: Section[] = STAIN_DEFAULTS;
const COOKIE = "panico_corantes";

function Page() {
  const [secs, setSecs] = useState<Section[]>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setSecs(readCookie(COOKIE, DEFAULTS)); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, secs); }, [secs, loaded]);
  useEffect(() => onRemove((id) => setSecs((all) => all.map((s) => ({ ...s, timers: s.timers.filter((x) => x.id !== id) })))), []);

  const upd = (id: string, f: (s: Section) => Section) => setSecs(secs.map((s) => (s.id === id ? f(s) : s)));
  const updT = (sid: string, tid: string, p: Partial<T>) => upd(sid, (s) => ({ ...s, timers: s.timers.map((x) => (x.id === tid ? { ...x, ...p } : x)) }));

  return (
    <AppShell>
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="flex justify-end">
          <Button onClick={() => setSecs([...secs, { id: uid(), name: "Nova seção", timers: [t("Timer 1", 5)] }])}>
            <Plus className="h-4 w-4" /> Adicionar seção
          </Button>
        </div>
        {secs.length === 0 && <p className="text-center text-sm text-muted-foreground">Nenhuma seção. Adicione uma acima.</p>}
        {secs.map((s) => (
          <section key={s.id} className="relative border-t pt-5">
            <Button variant="outline" size="icon" onClick={() => { if (confirm(`Excluir a seção "${s.name}"?`)) { s.timers.forEach((x) => removeTimer(x.id)); setSecs(secs.filter((x) => x.id !== s.id)); } }}
              aria-label="Excluir seção" title="Excluir seção" className="absolute right-0 top-3 text-muted-foreground hover:text-destructive">
              <Minus className="h-4 w-4" />
            </Button>
            <input value={s.name} onChange={(e) => upd(s.id, (x) => ({ ...x, name: e.target.value }))} aria-label="Nome da seção"
              className="mb-2 mr-12 w-[calc(100%-3rem)] border-b border-transparent bg-transparent text-xl font-bold text-primary outline-none hover:border-border focus:border-accent" />
            <label className="mb-4 flex items-center gap-2 text-sm text-muted-foreground">
              <input type="checkbox" checked={!!s.chain} onChange={(e) => upd(s.id, (x) => ({ ...x, chain: e.target.checked }))} />
              Iniciar o próximo timer automaticamente 1 minuto após o anterior terminar
            </label>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.timers.map((x, i) => (
                <ClockTimer key={x.id} id={x.id} page="/corantes" label={x.label} cfg={x} next={s.chain ? s.timers[i + 1]?.id : undefined}
                  onChange={(c) => updT(s.id, x.id, c)}
                  onRename={(l) => updT(s.id, x.id, { label: l })}
                  onRemove={() => { removeTimer(x.id); upd(s.id, (y) => ({ ...y, timers: y.timers.filter((z) => z.id !== x.id) })); }} />
              ))}
              <Button variant="ghost" onClick={() => upd(s.id, (y) => ({ ...y, timers: [...y.timers, t(`Timer ${y.timers.length + 1}`, 5)] }))}
                className="h-auto min-h-40 flex-col rounded-lg border-2 border-dashed text-muted-foreground hover:border-accent hover:text-primary">
                <Plus className="h-6 w-6" /> Adicionar timer
              </Button>
            </div>
          </section>
        ))}
      </main>
    </AppShell>
  );
}
