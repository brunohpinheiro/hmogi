import { createFileRoute } from "@tanstack/react-router";
import { Plus, RotateCcw, Settings2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { readCookie, uid, writeCookie } from "@/lib/alarm";
import { bump, cellsPerMl, display, resetCounters, URINE_DEFAULTS, type Counter, type CounterKind } from "@/lib/urinalise";

export const Route = createFileRoute("/urinalise")({
  head: () => ({
    meta: [
      { title: "Urinálise — Núcleo Técnico Hospitalar" },
      { name: "description", content: "Contador de células por teclado e cálculo de células/mL na câmara de Neubauer." },
      { property: "og:title", content: "Urinálise — Núcleo Técnico Hospitalar" },
      { property: "og:description", content: "Contador de células por teclado e cálculo de células/mL na câmara de Neubauer." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const COOKIE = "urinalise_contadores_v1";
const VOL = "urinalise_volumes_v1";
const KINDS: Record<CounterKind, string> = { numero: "Contagem com números", cruz: "Contagem com +", lista: "Lista de itens" };
const fmtN = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });

function Page() {
  const [counters, setCounters] = useState<Counter[]>(URINE_DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [vol, setVol] = useState({ initial: 10, final: 1 });
  const [cells, setCells] = useState(0);
  useEffect(() => { setCounters(readCookie(COOKIE, URINE_DEFAULTS)); setVol(readCookie(VOL, { initial: 10, final: 1 })); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, counters); }, [counters, loaded]);
  useEffect(() => { if (loaded) writeCookie(VOL, vol); }, [vol, loaded]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (el && el.closest("input, textarea, select, [contenteditable=true]"))) return;
      if (e.key === "Backspace") {
        e.preventDefault();
        setCounters(resetCounters);
        setCells(0);
        return;
      }
      const k = e.key.toLowerCase();
      if (!counters.some((c) => c.key.toLowerCase() === k)) return;
      e.preventDefault();
      setCounters((cs) => cs.map((c) => (c.key.toLowerCase() === k ? bump(c) : c)));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [counters]);

  const upd = (id: string, p: Partial<Counter>) => setCounters(counters.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const result = cellsPerMl(cells, vol.initial, vol.final);
  const input = "mt-1 block w-full rounded-md border bg-background px-2 py-1";

  return (
    <AppShell>
      <main className="mx-auto max-w-5xl space-y-6 px-6 py-8">
        <section className="rounded-lg border bg-card p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Contador</h2>
            <div className="flex gap-2">
              <Button variant="ghost" size="sm" onClick={() => { setCounters(resetCounters); setCells(0); }}><RotateCcw className="h-4 w-4" /> Zerar</Button>
              <Button variant="ghost" size="sm" onClick={() => setEditing(!editing)} aria-expanded={editing}><Settings2 className="h-4 w-4" /> {editing ? "Concluir" : "Configurar"}</Button>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {counters.map((c) => (
              <div key={c.id} className="rounded-lg border bg-background p-3">
                {editing ? (
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-end"><Button variant="ghost" size="icon" aria-label={`Remover ${c.name}`} onClick={() => setCounters(counters.filter((x) => x.id !== c.id))}><X className="h-4 w-4" /></Button></div>
                    <label className="block text-xs text-muted-foreground">Nome<input className={input} value={c.name} onChange={(e) => upd(c.id, { name: e.target.value })} /></label>
                    <label className="block text-xs text-muted-foreground">Tecla<input className={input} maxLength={1} value={c.key} onChange={(e) => upd(c.id, { key: e.target.value.slice(-1) })} /></label>
                    <label className="block text-xs text-muted-foreground">Tipo
                      <select className={input} value={c.kind} onChange={(e) => upd(c.id, { kind: e.target.value as CounterKind, value: 0 })}>
                        {Object.entries(KINDS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                      </select>
                    </label>
                    {c.kind === "lista" && (
                      <label className="block text-xs text-muted-foreground">Itens (separados por vírgula)
                        <input className={input} value={(c.items ?? []).join(", ")} onChange={(e) => upd(c.id, { items: e.target.value.split(",").map((s) => s.trim()).filter(Boolean), value: 0 })} />
                      </label>
                    )}
                  </div>
                ) : (
                  <button type="button" className="w-full text-left" onClick={() => upd(c.id, bump(c))}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium">{c.name}</span>
                      <kbd className="rounded border px-1.5 text-xs text-muted-foreground">{c.key}</kbd>
                    </div>
                    <p className="mt-3 font-timer text-3xl tabular-nums text-primary" data-testid={`valor-${c.id}`}>{display(c)}</p>
                  </button>
                )}
              </div>
            ))}
            {editing && (
              <button type="button" className="flex min-h-32 items-center justify-center gap-2 rounded-lg border border-dashed text-sm text-muted-foreground"
                onClick={() => setCounters([...counters, { id: uid(), name: "Novo item", key: String(counters.length + 1).slice(-1), kind: "numero", value: 0 }])}>
                <Plus className="h-4 w-4" /> Adicionar
              </button>
            )}
          </div>
          {!editing && <p className="mt-3 text-xs text-muted-foreground">Aperte a tecla indicada em cada quadro, ou clique nele, para contar.</p>}
        </section>

        <section className="rounded-lg border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted-foreground">Células/mL</h2>
          <div className="grid gap-3 text-sm sm:grid-cols-4">
            <label className="block text-xs text-muted-foreground">Volume inicial (mL)<input type="number" min={0} step="any" className={input} value={vol.initial} onChange={(e) => setVol({ ...vol, initial: Number(e.target.value) })} /></label>
            <label className="block text-xs text-muted-foreground">Volume final (mL)<input type="number" min={0} step="any" className={input} value={vol.final} onChange={(e) => setVol({ ...vol, final: Number(e.target.value) })} /></label>
            <label className="block text-xs text-muted-foreground">Volume da câmara (mL)<input className={input} value="0,0001" readOnly disabled /></label>
            <label className="block text-xs text-muted-foreground">Células contadas<input type="number" min={0} className={input} value={cells} onChange={(e) => setCells(Number(e.target.value))} /></label>
          </div>
          <p className="mt-4 text-sm text-muted-foreground">Resultado</p>
          <output aria-label="Células por mL" className="block font-timer text-4xl tabular-nums text-primary">{result === null ? "—" : `${fmtN(result)} células/mL`}</output>
          <p className="mt-3 text-xs text-muted-foreground">Fórmula: células contadas × volume final ÷ (volume inicial × 0,0001).</p>
          <p className="mt-1 text-xs text-muted-foreground">Observação: o cálculo é baseado na contagem de células em apenas um quadrante da Câmara de Neubauer.</p>
        </section>
      </main>
    </AppShell>
  );
}
