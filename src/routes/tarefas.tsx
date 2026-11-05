import { createFileRoute } from "@tanstack/react-router";
import { Bell, BellOff, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { SoundPicker } from "@/components/ClockTimer";
import { TaskCalendar } from "@/components/TaskCalendar";
import { Button } from "@/components/ui/button";
import { askNotify, SOUNDS, uid } from "@/lib/alarm";
import { dueAt, loadTasks, onTasksChange, saveTasks, type Task } from "@/lib/tasks";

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

function Page() {
  const [list, setList] = useState<Task[]>([]);
  const [day, setDay] = useState<string | null>(null);
  const [f, setF] = useState({ desc: "", date: "", time: "", notify: true, sound: "bip" });
  useEffect(() => { setList(loadTasks()); setF((x) => ({ ...x, date: today() })); return onTasksChange(() => setList(loadTasks())); }, []);
  const save = (t: Task[]) => { setList(t); saveTasks(t); };
  const upd = (id: string, p: Partial<Task>) => save(list.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const sorted = [...list].sort((a, b) => Number(a.done) - Number(b.done) || dueAt(a) - dueAt(b));
  const visible = day ? sorted.filter((t) => t.date === day) : sorted;

  return (
    <AppShell>
      <main className="mx-auto max-w-3xl space-y-6 px-6 py-8">
        <TaskCalendar tasks={list} selected={day} onSelect={(d) => { setDay(d); if (d) setF((x) => ({ ...x, date: d })); }} />
        <form onSubmit={(e) => {
          e.preventDefault(); if (!f.desc.trim()) return;
          if (f.notify) askNotify();
          save([...list, { id: uid(), ...f, desc: f.desc.trim(), done: false, fired: false }]);
          setF({ ...f, desc: "" });
        }} className="space-y-3 rounded-lg border bg-card p-4 shadow-sm text-sm">
          <input aria-label="Descrição" value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} placeholder="Descrição da tarefa" className="w-full rounded-md border bg-background px-3 py-2" />
          <div className="flex flex-wrap items-center gap-3">
            <input aria-label="Dia" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} className="rounded-md border bg-background px-2 py-1" />
            <input aria-label="Horário" type="time" value={f.time} onChange={(e) => setF({ ...f, time: e.target.value })} className="rounded-md border bg-background px-2 py-1" />
            <div className="min-w-48 flex-1"><SoundPicker value={f.sound} onChange={(sound) => setF({ ...f, sound })} /></div>
            <label className="flex items-center gap-2"><input type="checkbox" checked={f.notify} onChange={(e) => setF({ ...f, notify: e.target.checked })} /> Notificação</label>
            <Button type="submit"><Plus className="h-4 w-4" /> Adicionar</Button>
          </div>
        </form>
        {visible.length === 0 && <p className="text-center text-sm text-muted-foreground">{day ? "Nenhuma tarefa neste dia." : "Nenhuma tarefa."}</p>}
        <ul className="space-y-2">
          {visible.map((t) => (
            <li key={t.id} className={`flex items-center gap-3 rounded-lg border bg-card px-4 py-3 ${t.fired && !t.done ? "border-destructive" : ""}`}>
              <input type="checkbox" aria-label="Concluída" checked={t.done} onChange={(e) => upd(t.id, { done: e.target.checked })} className="h-4 w-4" />
              <div className="min-w-0 flex-1">
                <p className={`truncate font-medium ${t.done ? "text-muted-foreground line-through" : ""}`}>{t.desc}</p>
                <p className="text-xs text-muted-foreground">
                  {t.date ? new Date(`${t.date}T00:00`).toLocaleDateString("pt-BR") : "Sem data"}{t.time && ` às ${t.time}`} · {SOUNDS[t.sound]?.label ?? "Sem som"}
                </p>
              </div>
              <Button variant="ghost" size="icon" aria-label={t.notify ? "Desativar notificação" : "Ativar notificação"} onClick={() => { if (!t.notify) askNotify(); upd(t.id, { notify: !t.notify }); }}>
                {t.notify ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4 text-muted-foreground" />}
              </Button>
              <Button variant="ghost" size="icon" aria-label="Excluir tarefa" onClick={() => save(list.filter((x) => x.id !== t.id))} className="hover:text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </li>
          ))}
        </ul>
      </main>
    </AppShell>
  );
}
