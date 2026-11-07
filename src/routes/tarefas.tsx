import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellOff, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { AppShell } from "@/components/AppShell";
import { SoundPicker } from "@/components/ClockTimer";
import { MultiDayPicker, TaskCalendar } from "@/components/TaskCalendar";
import { Button } from "@/components/ui/button";
import { askNotify, SOUNDS, uid } from "@/lib/alarm";
import { dueAt, editTask, loadTasks, occursOn, onTasksChange, REPEAT_LABELS, saveTasks, type Repeat, type Task } from "@/lib/tasks";

export const Route = createFileRoute("/tarefas")({
  head: () => ({
    meta: [
      { title: "Tarefas — Núcleo Técnico Hospitalar" },
      { name: "description", content: "Lista de tarefas com dia, horário, som e notificação do navegador." },
      { property: "og:title", content: "Tarefas — Núcleo Técnico Hospitalar" },
      { property: "og:description", content: "Lista de tarefas com dia, horário, som e notificação do navegador." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const today = () => new Date().toLocaleDateString("sv-SE");
const blank = () => ({ desc: "", date: "", time: "", notify: true, sound: "bip", repeat: "none" as Repeat, days: [] as string[] });

function Page() {
  const [list, setList] = useState<Task[]>([]);
  const [day, setDay] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [f, setF] = useState(blank());
  const [editing, setEditing] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    setList(loadTasks());
    setF((x) => ({ ...x, date: today() }));
    return onTasksChange(() => setList(loadTasks()));
  }, []);

  const save = (t: Task[]) => { setList(t); saveTasks(t); };
  const upd = (id: string, p: Partial<Task>) => save(list.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const sorted = [...list].sort((a, b) => Number(a.done) - Number(b.done) || dueAt(a) - dueAt(b));
  const shown = day ?? today();
  const visible = all ? sorted : sorted.filter((t) => occursOn(t, shown));
  const heading = all ? "Todas as tarefas" : day ? `Tarefas de ${new Date(`${day}T00:00`).toLocaleDateString("pt-BR")}` : "Tarefas de hoje";
  const editingTask = editing ? list.find((t) => t.id === editing) : undefined;

  const reset = () => { setEditing(null); setF({ ...blank(), date: day ?? today() }); };

  const startEdit = (t: Task) => {
    setEditing(t.id);
    setF({ desc: t.desc, date: t.date, time: t.time, notify: t.notify, sound: t.sound, repeat: t.repeat ?? "none", days: t.days ?? [] });
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!f.desc.trim()) return;
    if (f.repeat === "days" && !f.days.length) return;
    const selectedDays = [...f.days].sort();
    const data = { ...f, days: selectedDays, desc: f.desc.trim(), date: f.repeat === "days" ? (selectedDays.find((d) => d >= today()) ?? selectedDays[0] ?? f.date) : f.date };
    if (f.notify) askNotify();
    if (editing) {
      const next = editTask(list, editing, data);
      save(next);
      const moved = next.find((t) => t.id === editing);
      if (moved && !all && moved.date && moved.date !== shown) setDay(moved.date);
      reset();
    } else {
      save([...list, { id: uid(), ...data, done: false, fired: false }]);
      setF({ ...f, desc: "" });
    }
  };

  return (
    <AppShell>
      <main className="mx-auto grid max-w-6xl gap-6 px-6 py-8 lg:grid-cols-[1fr_360px]">
        <aside className="lg:order-2"><div className="lg:sticky lg:top-6">
          <TaskCalendar tasks={list} selected={day} onSelect={(d) => { setDay(d); setAll(false); if (d) setF((x) => ({ ...x, date: d })); }} />
        </div></aside>
        <div className="space-y-4 lg:order-1">
        <form ref={formRef} onSubmit={submit} className="space-y-3 rounded-lg border bg-card p-4 shadow-sm text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              {editing ? `Editando: ${editingTask?.desc ?? "tarefa"}` : "Nova tarefa"}
            </h2>
            {editing && (
              <Button type="button" variant="ghost" size="sm" onClick={reset}>
                <X className="h-4 w-4" /> Cancelar
              </Button>
            )}
          </div>
          <input aria-label="Descrição" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Descrição da tarefa" className="w-full rounded-md border bg-background px-3 py-2" />
          <div className="flex flex-wrap items-center gap-3">
            <input aria-label="Dia" type="date" disabled={f.repeat === "days"} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className="rounded-md border bg-background px-2 py-1" />
            <input aria-label="Horário" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className="rounded-md border bg-background px-2 py-1" />
            <div className="min-w-48 flex-1"><SoundPicker page="/tarefas" value={f.sound} onChange={(sound) => setF({ ...f, sound })} /></div>
            <select aria-label="Repetição" value={f.repeat} onChange={(e) => setF({ ...f, repeat: e.target.value as Repeat })} className="rounded-md border bg-background px-2 py-1">
              {(Object.keys(REPEAT_LABELS) as Repeat[]).map((r) => <option key={r} value={r}>{REPEAT_LABELS[r]}</option>)}
            </select>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.notify} onChange={(e) => setF({ ...f, notify: e.target.checked })} /> Notificação</label>
            <Button type="submit">
              {editing ? <><Check className="h-4 w-4" /> Salvar</> : <><Plus className="h-4 w-4" /> Adicionar</>}
            </Button>
          </div>
          {f.repeat === "days" && <MultiDayPicker value={f.days} onChange={(days) => setF({ ...f, days })} />}
        </form>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{heading}</h2>
          <Button variant={all ? "default" : "outline"} size="sm" aria-pressed={all} onClick={() => setAll(!all)}>
            {all ? "Ver do dia" : "Listar todas"}
          </Button>
        </div>
        {visible.length === 0 && <p className="text-center text-sm text-muted-foreground">{all ? "Nenhuma tarefa criada." : "Nenhuma tarefa neste dia."}</p>}
        <ul className="space-y-2">
          {visible.map((t) => (
            <li key={t.id} className={`flex items-center gap-3 rounded-lg border bg-card px-4 py-3 ${t.fired && !t.done ? "border-destructive" : ""} ${editing === t.id ? "border-primary ring-1 ring-primary" : ""}`}>
              <input type="checkbox" aria-label="Concluída" checked={t.done} onChange={(e) => upd(t.id, { done: e.target.checked })} className="h-4 w-4" />
              <div className="min-w-0 flex-1">
                <p className={`truncate font-medium ${t.done ? "text-muted-foreground line-through" : ""}`}>{t.desc}</p>
                <p className="text-xs text-muted-foreground">
                  {t.date ? new Date(`${t.date}T00:00`).toLocaleDateString("pt-BR") : "Sem data"}{t.time && ` às ${t.time}`} · {SOUNDS[t.sound]?.label ?? "Sem som"}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label="Editar tarefa" onClick={() => startEdit(t)}>
                <Pencil className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" aria-label={t.notify ? "Desativar notificação" : "Ativar notificação"} onClick={() => { if (!t.notify) askNotify(); upd(t.id, { notify: !t.notify }); }}>
                {t.notify ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
              </Button>
              <Button variant="ghost" size="icon" aria-label="Excluir tarefa" onClick={() => { if (editing === t.id) reset(); save(list.filter((x) => x.id !== t.id)); }} className="hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
        </div>
      </main>
    </AppShell>
  );
}
