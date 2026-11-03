import { Minus, Settings2 } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { fmt, playSound, SOUNDS, type TimerCfg } from "@/lib/alarm";
import { useTimer } from "@/lib/timer-store";

type Props = {
  id: string;
  page: string;
  label: string;
  cfg: TimerCfg;
  onChange: (c: TimerCfg) => void;
  onRename?: (l: string) => void;
  onRemove?: () => void;
};

export function ClockTimer({ id, page, label, cfg, onChange, onRename, onRemove }: Props) {
  const t = useTimer(id, { label, page, minutes: cfg.minutes, sound: cfg.sound, repeat: cfg.repeat });
  const [edit, setEdit] = useState(false);
  const R = 88, C = 2 * Math.PI * R;
  const status = t.running ? "em andamento" : t.paused ? "pausado" : t.e.done ? "concluído" : "aguardando";

  return (
    <div className="relative flex min-w-0 flex-col items-center rounded-lg border bg-card p-5 shadow-sm">
      {onRemove && (
        <Button variant="ghost" size="icon" onClick={onRemove} aria-label="Remover timer" title="Remover timer" className="absolute right-1 top-1 h-7 w-7 text-muted-foreground hover:text-destructive">
          <Minus className="h-4 w-4" />
        </Button>
      )}
      {onRename ? (
        <input aria-label="Nome do timer" value={label} onChange={(e) => onRename(e.target.value)} className="mb-3 w-full bg-transparent px-6 text-center text-base font-bold text-primary outline-none focus:underline" />
      ) : (
        <p className="mb-3 text-base font-bold text-primary">{label}</p>
      )}
      <div className={`relative aspect-square w-full max-w-52 ${t.e.ringing ? "animate-panic" : ""}`}>
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          <circle cx="100" cy="100" r="98" className="fill-background stroke-border" strokeWidth="2" />
          {Array.from({ length: 60 }).map((_, i) => {
            const a = (i / 60) * 2 * Math.PI, big = i % 5 === 0;
            const r1 = big ? 80 : 83, r2 = 86;
            return <line key={i} x1={100 + r1 * Math.cos(a)} y1={100 + r1 * Math.sin(a)} x2={100 + r2 * Math.cos(a)} y2={100 + r2 * Math.sin(a)} className="stroke-muted-foreground/50" strokeWidth={big ? 2 : 1} />;
          })}
          <circle cx="100" cy="100" r={R} fill="none" className="stroke-secondary" strokeWidth="6" />
          <circle cx="100" cy="100" r={R} fill="none" className={t.e.done ? "stroke-destructive" : "stroke-accent"} strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - t.progress)} style={{ transition: "stroke-dashoffset 0.5s linear" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-timer text-4xl font-semibold tabular-nums text-primary">{fmt(t.remaining)}</span>
          <span className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{status}</span>
          {!t.pristine && <span className="text-[10px] text-muted-foreground">total {fmt(t.total)}</span>}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {t.running ? (
          <Button variant="outline" onClick={t.pause}>Pausar</Button>
        ) : t.paused ? (
          <Button onClick={t.resume}>Continuar</Button>
        ) : (
          <Button onClick={t.start}>{t.e.done ? "Reiniciar" : "Iniciar"}</Button>
        )}
        {(t.running || t.paused) && <Button variant="outline" onClick={t.stop}>Parar</Button>}
        {t.e.ringing && <Button variant="destructive" onClick={t.dismiss} className="animate-panic">Dispensar</Button>}
        <Button variant="outline" size="icon" onClick={() => setEdit(!edit)} aria-label="Configurar" title="Configurar timer" aria-expanded={edit} className={edit ? "bg-secondary" : ""}>
          <Settings2 className="h-4 w-4" />
        </Button>
      </div>
      {edit && (
        <div className="mt-4 w-full space-y-2 border-t pt-3 text-sm">
          <label className="flex items-center justify-between gap-2">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">Minutos</span>
            <input type="number" min={0.5} step={0.5} max={720} value={cfg.minutes} disabled={t.running || t.paused}
              onChange={(e) => onChange({ ...cfg, minutes: Math.max(0.5, Number(e.target.value) || 1) })}
              className="w-20 rounded-md border bg-background px-2 py-1 disabled:opacity-60" />
          </label>
          <SoundPicker value={cfg.sound} onChange={(sound) => onChange({ ...cfg, sound })} />
          <select value={cfg.repeat ? "1" : "0"} onChange={(e) => onChange({ ...cfg, repeat: e.target.value === "1" })} className="w-full rounded-md border bg-background px-2 py-1">
            <option value="0">Tocar apenas uma vez</option>
            <option value="1">Tocar até ser dispensado</option>
          </select>
        </div>
      )}
    </div>
  );
}

export function SoundPicker({ value, onChange }: { value: string; onChange: (s: string) => void }) {
  return (
    <div className="flex gap-1.5">
      <select aria-label="Som" value={value} onChange={(e) => onChange(e.target.value)} className="w-full rounded-md border bg-background px-2 py-1 text-sm">
        {Object.entries(SOUNDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
      </select>
      <Button variant="outline" size="sm" type="button" onClick={() => playSound(value)} className="h-auto px-2">Ouvir</Button>
    </div>
  );
}
