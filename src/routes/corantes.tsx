import { createFileRoute } from "@tanstack/react-router";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ClockTimer } from "@/components/ClockTimer";
import { readCookie, uid, writeCookie, type TimerCfg } from "@/lib/alarm";

export const Route = createFileRoute("/corantes")({
  head: () => ({
    meta: [
      { title: "Corantes — Hospital Ipiranga" },
      { name: "description", content: "Timers de coloração organizados por seções, como Leishman." },
      { property: "og:title", content: "Corantes — Hospital Ipiranga" },
      { property: "og:description", content: "Timers de coloração organizados por seções, como Leishman." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

type T = TimerCfg & { id: string; label: string };
type Section = { id: string; name: string; timers: T[] };
const t = (label: string, minutes: number): T => ({ id: uid(), label, minutes, sound: "bip", repeat: false });
const DEFAULTS: Section[] = [{ id: "leishman", name: "Leishman", timers: [t("Corante", 3), t("Tampão", 5)] }];
const COOKIE = "panico_corantes";

function Page() {
  const [secs, setSecs] = useState<Section[]>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setSecs(readCookie(COOKIE, DEFAULTS)); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, secs); }, [secs, loaded]);

  const upd = (id: string, f: (s: Section) => Section) => setSecs(secs.map((s) => (s.id === id ? f(s) : s)));
  const updT = (sid: string, tid: string, p: Partial<T>) => upd(sid, (s) => ({ ...s, timers: s.timers.map((x) => (x.id === tid ? { ...x, ...p } : x)) }));

  return (
    <AppShell subtitle="Corantes">
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <div className="flex justify-end">
          <button onClick={() => setSecs([...secs, { id: uid(), name: "Nova seção", timers: [t("Timer 1", 5)] }])}
            className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
            <Plus className="h-4 w-4" /> Adicionar seção
          </button>
        </div>
        {secs.length === 0 && <p className="text-center text-sm text-muted-foreground">Nenhuma seção. Adicione uma acima.</p>}
        {secs.map((s) => (
          <section key={s.id} className="relative rounded-xl border bg-card/50 p-5 shadow-sm">
            <button onClick={() => { if (confirm(`Excluir a seção "${s.name}"?`)) setSecs(secs.filter((x) => x.id !== s.id)); }}
              aria-label="Excluir seção" className="absolute right-3 top-3 rounded-md border p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive">
              <Minus className="h-4 w-4" />
            </button>
            <input value={s.name} onChange={(e) => upd(s.id, (x) => ({ ...x, name: e.target.value }))} aria-label="Nome da seção"
              className="mb-4 mr-12 w-[calc(100%-3rem)] border-b border-transparent bg-transparent font-serif text-xl font-bold text-primary outline-none hover:border-border focus:border-accent" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {s.timers.map((x) => (
                <ClockTimer key={x.id} label={x.label} cfg={x}
                  onChange={(c) => updT(s.id, x.id, c)}
                  onRename={(l) => updT(s.id, x.id, { label: l })}
                  onRemove={() => upd(s.id, (y) => ({ ...y, timers: y.timers.filter((z) => z.id !== x.id) }))} />
              ))}
              <button onClick={() => upd(s.id, (y) => ({ ...y, timers: [...y.timers, t(`Timer ${y.timers.length + 1}`, 5)] }))}
                className="flex min-h-40 flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm text-muted-foreground hover:border-accent hover:text-primary">
                <Plus className="h-6 w-6" /> Adicionar timer
              </button>
            </div>
          </section>
        ))}
      </main>
    </AppShell>
  );
}
