import { Minus, Settings2 } from "lucide-react";
import { useState } from "react";
import { FlashBanner } from "@/components/AppShell";
import { useAlarmTimer } from "@/hooks/use-alarm-timer";
import { fmt, playSound, SOUNDS, type TimerCfg } from "@/lib/alarm";

type Props = {
  label: string;
  cfg: TimerCfg;
  onChange: (c: TimerCfg) => void;
  onRename?: (l: string) => void;
  onRemove?: () => void;
};

export function ClockTimer({ label, cfg, onChange, onRename, onRemove }: Props) {
  const t = useAlarmTimer({ ...cfg, message: `Tempo esgotado: ${label}` });
  const [edit, setEdit] = useState(false);
  const R = 88, C = 2 * Math.PI * R;

  return (
    <div className="relative flex flex-col items-center rounded-xl border bg-card p-5 shadow-sm">
      {t.flash && <FlashBanner text={`Tempo esgotado: ${label}`} />}
      {onRemove && (
        <button onClick={onRemove} aria-label="Remover timer" className="absolute right-2 top-2 rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-destructive">
          <Minus className="h-4 w-4" />
        </button>
      )}
      {onRename ? (
        <input value={label} onChange={(e) => onRename(e.target.value)} className="mb-3 w-full bg-transparent text-center font-serif text-base font-bold text-primary outline-none focus:underline" />
      ) : (
        <p className="mb-3 font-serif text-base font-bold text-primary">{label}</p>
      )}
      <div className={`relative h-52 w-52 ${t.ringing ? "animate-panic" : ""}`}>
        <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
          <circle cx="100" cy="100" r="98" className="fill-background stroke-border" strokeWidth="2" />
          {Array.from({ length: 60 }).map((_, i) => {
            const a = (i / 60) * 2 * Math.PI, big = i % 5 === 0;
            const r1 = big ? 80 : 83, r2 = 86;
            return <line key={i} x1={100 + r1 * Math.cos(a)} y1={100 + r1 * Math.sin(a)} x2={100 + r2 * Math.cos(a)} y2={100 + r2 * Math.sin(a)} className="stroke-muted-foreground/50" strokeWidth={big ? 2 : 1} />;
          })}
          <circle cx="100" cy="100" r={R} fill="none" className="stroke-secondary" strokeWidth="6" />
          <circle cx="100" cy="100" r={R} fill="none" className={t.done ? "stroke-destructive" : "stroke-accent"} strokeWidth="6" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - t.progress)} style={{ transition: "stroke-dashoffset 0.5s linear" }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-timer text-4xl font-bold tabular-nums text-primary">{fmt(t.remaining)}</span>
          <span className="mt-1 text-[10px] uppercase tracking-widest text-muted-foreground">{t.running ? "em andamento" : t.done ? "concluído" : `${cfg.minutes} min`}</span>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-2">
        {t.running ? (
          <button onClick={t.stop} className="rounded-md border px-5 py-2 text-sm font-semibold hover:bg-muted">Parar</button>
        ) : (
          <button onClick={t.start} className="rounded-md bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">{t.done ? "Reiniciar" : "Iniciar"}</button>
        )}
        {t.ringing && <button onClick={t.dismiss} className="animate-panic rounded-md bg-destructive px-4 py-2 text-sm font-semibold text-destructive-foreground">Dispensar</button>}
        <button onClick={() => setEdit(!edit)} aria-label="Configurar" className={`rounded-md border px-2.5 py-2 hover:bg-muted ${edit ? "bg-secondary" : ""}`}>
          <Settings2 className="h-4 w-4" />
        </button>
      </div>
      {edit && (
        <div className="mt-4 w-full space-y-2 border-t pt-3 text-sm">
          <label className="flex items-center justify-between gap-2">
            <span className="text-xs uppercase tracking-wide text-muted-foreground">Minutos</span>
            <input type="number" min={0.5} step={0.5} max={720} value={cfg.minutes} disabled={t.running}
              onChange={(e) => onChange({ ...cfg, minutes: Math.max(0.5, Number(e.target.value) || 1) })}
              className="w-20 rounded-md border bg-background px-2 py-1 disabled:opacity-60" />
          </label>
          <div className="flex gap-2">
            <select value={cfg.sound} onChange={(e) => onChange({ ...cfg, sound: e.target.value })} className="w-full rounded-md border bg-background px-2 py-1">
              {Object.entries(SOUNDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </select>
            <button type="button" onClick={() => playSound(cfg.sound)} className="rounded-md border px-2 hover:bg-muted">Ouvir</button>
          </div>
          <select value={cfg.repeat ? "1" : "0"} onChange={(e) => onChange({ ...cfg, repeat: e.target.value === "1" })} className="w-full rounded-md border bg-background px-2 py-1">
            <option value="0">Tocar apenas uma vez</option>
            <option value="1">Tocar até ser dispensado</option>
          </select>
        </div>
      )}
    </div>
  );
}
