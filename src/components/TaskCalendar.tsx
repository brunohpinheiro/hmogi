import { ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Task } from "@/lib/tasks";

const WD = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];
const pad = (n: number) => String(n).padStart(2, "0");
export const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** Month calendar that shows which days have tasks and lets the user pick a day. */
export function TaskCalendar({ tasks, selected, onSelect }: { tasks: Task[]; selected: string | null; onSelect: (d: string | null) => void }) {
  const [cursor, setCursor] = useState(() => { const d = new Date(); d.setDate(1); return d; });

  const byDay = useMemo(() => {
    const m = new Map<string, { total: number; pending: number }>();
    for (const t of tasks) {
      if (!t.date) continue;
      const e = m.get(t.date) ?? { total: 0, pending: 0 };
      e.total += 1; if (!t.done) e.pending += 1;
      m.set(t.date, e);
    }
    return m;
  }, [tasks]);

  const year = cursor.getFullYear(), month = cursor.getMonth();
  const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7; // Monday-first
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const today = dayKey(new Date());
  const move = (n: number) => setCursor(new Date(year, month + n, 1));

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
