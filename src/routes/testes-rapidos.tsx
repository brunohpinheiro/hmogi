import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ClockTimer, SoundPicker } from "@/components/ClockTimer";
import { LotTable } from "@/components/LotTable";
import { Button } from "@/components/ui/button";
import { QUICK_DEFAULTS, readCookie, uid, writeCookie, type QuickPreset } from "@/lib/alarm";
import { dismissRinging, remove, removePage, spawnQuick, update, useTimers } from "@/lib/timer-store";

export const Route = createFileRoute("/testes-rapidos")({
  head: () => ({
    meta: [
      { title: "Testes rápidos — Núcleo Técnico Hospitalar" },
      { name: "description", content: "Botões rápidos configuráveis que iniciam timers para testes rápidos." },
      { property: "og:title", content: "Testes rápidos — Núcleo Técnico Hospitalar" },
      { property: "og:description", content: "Botões rápidos configuráveis que iniciam timers para testes rápidos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const PAGE = "/testes-rapidos";
const COOKIE = "panico_botoes_rapidos_v2";
const MAPA = "https://docs.google.com/document/d/1Afn3vb12YBrG4_KiRyJyH5C6QVq7lZ-6v9Oryl-ggQk/edit?tab=t.0";

function Page() {
  const [presets, setPresets] = useState<QuickPreset[]>(QUICK_DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState({ label: "", minutes: 15, sound: "pulso", repeat: true, autoDelete: true });
  const [editing, setEditing] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const blank = { label: "", minutes: 15, sound: "pulso", repeat: true, autoDelete: true };
  useEffect(() => { setPresets(readCookie(COOKIE, QUICK_DEFAULTS)); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, presets); }, [presets, loaded]);
  useEffect(() => {
    // Number keys (top row or numeric keypad) start the matching quick button.
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (e.ctrlKey || e.metaKey || e.altKey || (el && el.closest("input, textarea, select, [contenteditable=true]"))) return;
      // Backspace dismisses the alarm(s) that ended on this screen.
      if (e.key === "Backspace") { if (dismissRinging(PAGE) > 0) e.preventDefault(); return; }
      const n = Number(e.key);
      const p = Number.isInteger(n) && n >= 1 ? presets[n - 1] : undefined;
      if (p) { e.preventDefault(); spawnQuick(p, PAGE); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [presets]);
  const s = useTimers();
  const timers = Object.values(s.timers).filter((e) => e.page === PAGE);

  const addPreset = () => {
    const minutes = Math.max(0.5, form.minutes || 1);
    const p = { id: editId ?? uid(), label: form.label.trim() || `${minutes} min`, minutes, sound: form.sound, repeat: form.repeat, autoDelete: form.autoDelete };
    setPresets(editId ? presets.map((x) => (x.id === editId ? p : x)) : [...presets, p]);
    setEditId(null); setForm(editId ? blank : { ...form, label: "" });
  };
  const startEdit = (p: QuickPreset) => {
    setEditId(p.id); setForm({ label: p.label, minutes: p.minutes, sound: p.sound, repeat: p.repeat, autoDelete: !!p.autoDelete });
  };

  return (
    <AppShell>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <div className="grid min-w-0 grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_28rem] lg:items-start">
        <section className="min-w-0 rounded-lg border bg-card p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Botões rápidos</h2>
            <div className="flex flex-wrap items-center gap-1">
              <Button asChild variant="ghost" size="sm" className="text-muted-foreground"><a href={MAPA} target="_blank" rel="noopener noreferrer"><ExternalLink className="h-3.5 w-3.5" /> Mapa de trabalho</a></Button>
              <Button variant="ghost" size="sm" onClick={() => { setEditing(!editing); setEditId(null); setForm(blank); }} aria-expanded={editing}>{editing ? "Concluir" : "Configurar botões"}</Button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {presets.length === 0 && <p className="text-sm text-muted-foreground">Nenhum botão. Use “Configurar botões” para criar.</p>}
            {presets.map((p, i) => (
              <div key={p.id} className="flex items-center">
                <Button onClick={() => spawnQuick(p, PAGE)} className={editing ? "rounded-r-none" : ""} title={i < 9 ? `Atalho: tecla ${i + 1}` : undefined}>
                  {i < 9 && <kbd className="rounded bg-primary-foreground/20 px-1.5 text-xs tabular-nums">{i + 1}</kbd>}{p.label}
                </Button>
                {editing && (
                  <Button variant="outline" size="icon" className="rounded-none border-r-0" aria-label={`Editar botão ${p.label}`} aria-pressed={editId === p.id} onClick={() => startEdit(p)}>
                    <Pencil className="h-4 w-4" />
                  </Button>
                )}
                {editing && (
                  <Button variant="outline" size="icon" className="rounded-l-none" aria-label={`Remover botão ${p.label}`} onClick={() => setPresets(presets.filter((x) => x.id !== p.id))}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </div>
          {editing && (
            <form onSubmit={(e) => { e.preventDefault(); addPreset(); }} className="mt-4 flex flex-wrap items-end gap-3 border-t pt-4 text-sm">
              <label className="block">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Nome</span>
                <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} placeholder="Ex.: Dengue" className="mt-1 block w-36 rounded-md border bg-background px-2 py-1" />
              </label>
              <label className="block">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Minutos</span>
                <input type="number" min={0.5} step={0.5} max={720} value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} className="mt-1 block w-20 rounded-md border bg-background px-2 py-1" />
              </label>
              <div className="min-w-44 flex-1">
                <span className="text-[10px] uppercase tracking-wide text-muted-foreground">Som</span>
                <div className="mt-1"><SoundPicker page={PAGE} value={form.sound} onChange={(sound) => setForm({ ...form, sound })} /></div>
              </div>
              <select aria-label="Alarme" value={form.repeat ? "1" : "0"} onChange={(e) => setForm({ ...form, repeat: e.target.value === "1" })} className="rounded-md border bg-background px-2 py-1">
                <option value="0">Tocar apenas uma vez</option>
                <option value="1">Tocar até ser dispensado</option>
              </select>
              <label className="flex items-center gap-2"><input type="checkbox" checked={form.autoDelete} onChange={(e) => setForm({ ...form, autoDelete: e.target.checked })} /> Excluir após dispensar</label>
              {editId ? (
                <>
                  <Button type="submit">Salvar botão</Button>
                  <Button type="button" variant="ghost" onClick={() => { setEditId(null); setForm(blank); }}>Cancelar</Button>
                </>
              ) : <Button type="submit"><Plus className="h-4 w-4" /> Adicionar botão</Button>}
            </form>
          )}
        </section>
        <LotTable />
        </div>

        <section className="min-w-0 rounded-lg border bg-card p-4 shadow-sm">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">
              Timers ativos
              {timers.length > 0 && <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium tabular-nums text-primary">{timers.length}</span>}
            </h2>
            {timers.length > 0 && (
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive" onClick={() => { if (confirm("Remover todos os timers?")) removePage(PAGE); }}>
                <Trash2 className="h-4 w-4" /> Remover todos
              </Button>
            )}
          </div>
          {timers.length === 0 ? (
            <p className="text-sm text-muted-foreground">Clique em um botão rápido para iniciar um timer.</p>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {timers.map((e) => (
                <ClockTimer key={e.id} id={e.id} page={PAGE} label={e.label} cfg={e} namesBelow
                  onChange={(c) => update(e.id, c)} onRename={(label) => update(e.id, { label })} onRemove={() => remove(e.id)} />
              ))}
            </div>
          )}
        </section>
      </main>
    </AppShell>
  );
}
