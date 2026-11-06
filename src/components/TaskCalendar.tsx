import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { occursOn, type Task } from "@/lib/tasks";

const WD = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Month calendar that shows which days have tasks and lets the user pick a day. */
export function TaskCalendar({ tasks, selected, onSelect }: { tasks: Task[]; selected: string | null; onSelect: (d: string | null) => void }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });

  const year = cursor.getFullYear(), month = cursor.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = dayKey(new Date());
  const move = (n: number) => setCursor(new Date(year, month + n, 1));
  const byDay = useMemo(() => {
    const m = new Map<string, { total: number; pending: number }>();
    for (let i = 1; i <= daysInMonth; i++) {
      const k = `${year}-${pad(month + 1)}-${pad(i)}`;
      const on = tasks.filter((t) => occursOn(t, k));
      if (on.length) m.set(k, { total: on.length, pending: on.filter((t) => !t.done).length });
    }
    return m;
  }, [tasks, year, month, daysInMonth]);

  return (
    <section aria-label="Calendário de tarefas" className="rounded-lg border bg-card p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between">
        <Button variant="ghost" size="icon" aria-label="Mês anterior" onClick={() => move(-1)}><ChevronLeft className="h-4 w-4" /></Button>
        <p className="text-sm font-semibold first-letter:uppercase">{cursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</p>
        <Button variant="ghost" size="icon" aria-label="Próximo mês" onClick={() => move(1)}><ChevronRight className="h-4 w-4" /></Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium uppercase text-muted-foreground">
        {WD.map((d) => <span key={d}>{d}</span>)}
      </div>
      <div className="mt-1 grid grid-cols-7 gap-1">
        {Array.from({ length: firstWeekday }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: daysInMonth }, (_, i) => {
          const key = `${year}-${pad(month + 1)}-${pad(i + 1)}`;
          const info = byDay.get(key);
          const isSel = selected === key;
          return (
            <button
              key={key}
              type="button"
              aria-label={`Dia ${i + 1}${info ? `, ${info.total} tarefa(s)` : ""}`}
              aria-pressed={isSel}
              onClick={() => onSelect(isSel ? null : key)}
              className={`flex h-9 flex-col items-center justify-center rounded-md text-sm transition-colors ${
                isSel ? "bg-primary text-primary-foreground" : key === today ? "font-bold ring-1 ring-primary" : "hover:bg-accent"
              }`}
            >
              {i + 1}
              {info && (
                <span className="flex gap-0.5" aria-hidden>
                  {Array.from({ length: Math.min(info.total, 3) }, (_, d) => (
                    <span key={d} className={`h-1 w-1 rounded-full ${isSel ? "bg-primary-foreground" : d < info.pending ? "bg-primary" : "bg-muted-foreground/40"}`} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      {selected && (
        <div className="mt-3 flex items-center justify-between border-t pt-2 text-xs text-muted-foreground">
          <span>Mostrando tarefas de {new Date(`${selected}T00:00`).toLocaleDateString("pt-BR")}</span>
          <button type="button" className="underline hover:text-foreground" onClick={() => onSelect(null)}>Limpar filtro</button>
        </div>
      )}
    </section>
  );
}

/** Small month grid to choose several days for a task. */
export function MultiDayPicker({ value, onChange }: { value: string[]; onChange: (d: string[]) => void }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });
  const year = cursor.getFullYear(), month = cursor.getMonth();
  const first = (new Date(year, month, 1).getDay() + 6) % 7, n = new Date(year, month + 1, 0).getDate();
  return (
    <div className="w-64 rounded-md border bg-background p-2">
      <div className="mb-1 flex items-center justify-between">
        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" aria-label="Mês anterior" onClick={() => setCursor(new Date(year, month - 1, 1))}><ChevronLeft className="h-3 w-3" /></Button>
        <span className="text-xs font-semibold first-letter:uppercase">{cursor.toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}</span>
        <Button type="button" variant="ghost" size="icon" className="h-6 w-6" aria-label="Próximo mês" onClick={() => setCursor(new Date(year, month + 1, 1))}><ChevronRight className="h-3 w-3" /></Button>
      </div>
      <div className="grid grid-cols-7 gap-0.5 text-center text-[10px] text-muted-foreground">{WD.map((d) => <span key={d}>{d[0]}</span>)}</div>
      <div className="grid grid-cols-7 gap-0.5">
        {Array.from({ length: first }, (_, i) => <span key={`e${i}`} />)}
        {Array.from({ length: n }, (_, i) => {
          const k = `${year}-${pad(month + 1)}-${pad(i + 1)}`, on = value.includes(k);
          return (
            <button key={k} type="button" aria-pressed={on} aria-label={`Escolher dia ${i + 1}`}
              onClick={() => onChange(on ? value.filter((x) => x !== k) : [...value, k].sort())}
              className={`h-7 rounded text-xs ${on ? "bg-primary text-primary-foreground" : "hover:bg-secondary"}`}>{i + 1}</button>
          );
        })}
      </div>
      <p className="mt-1 text-[10px] text-muted-foreground">{value.length} dia(s) escolhido(s)</p>
    </div>
  );
}
