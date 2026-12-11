import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { BarChart3, Hospital, MoonStar, Pause, Play, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { QuickNote } from "@/components/QuickNote";
import { TimerEndTime } from "@/components/TimerEndTime";
import { Button } from "@/components/ui/button";
import { ensureAudio, fmt, groupNames, isNightHour, nightLaughDue, laughTimeFor, PANIC_DEFAULT, playLaugh, readCookie, writeCookie, type TimerCfg } from "@/lib/alarm";
import { dismiss, ensurePanicStarted, isActive, pause, remainingOf, resume, useTimers } from "@/lib/timer-store";

const NAV = [
  { to: "/", label: "Resultados pânico" },
  { to: "/testes-rapidos", label: "Testes rápidos" },
  { to: "/corantes", label: "Corantes" },
  { to: "/urinalise", label: "Urinálise" },
  { to: "/ramais", label: "Ramais" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    // Manual choice wins; only fall back to the night-hour auto when the user never toggled.
    const manual = readCookie<boolean | null>("panico_dark", null);
    setDark(manual ?? isNightHour(new Date()));
  }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const toggle = () => { setDark(!dark); writeCookie("panico_dark", !dark); };
  useEffect(() => {
    ensurePanicStarted({ ...PANIC_DEFAULT, ...readCookie<Partial<TimerCfg>>("panico_cfg", {}) });
    const unlock = () => { ensureAudio(); };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); };
  }, []);
  useEffect(() => {
    const id = setInterval(() => {
      // One random moment per night between 00:00 and 06:00, kept in this browser.
      const d = new Date(), key = d.toLocaleDateString("sv-SE");
      let plan: { day: string; at: number; played?: boolean } | null = null;
      try { plan = JSON.parse(localStorage.getItem("night_laugh") ?? "null"); } catch { plan = null; }
      if (!plan || plan.day !== key) { plan = { day: key, at: laughTimeFor(d, Math.random()) }; localStorage.setItem("night_laugh", JSON.stringify(plan)); }
      if (!plan.played && nightLaughDue(d, plan.at, readCookie<boolean>("night_laugh_enabled", true))) { localStorage.setItem("night_laugh", JSON.stringify({ ...plan, played: true })); playLaugh(); }
    }, 5000);
    return () => clearInterval(id);
  }, []);
  const s = useTimers();

  return (
    <div className="min-h-screen bg-background">
      {s.flash && <FlashBanner text={s.flash} />}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-5 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <Hospital aria-label="Hospital" className="h-10 w-10 shrink-0 text-accent sm:h-12 sm:w-12" />
            <div className="min-w-0 border-l pl-3 sm:pl-4">
              <h1 className="text-lg font-bold text-primary sm:text-xl">Núcleo Técnico Hospitalar</h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <MinimizedTimers />
            <Button asChild variant="outline" size="icon" aria-label="Estatísticas" title="Estatísticas"><Link to="/estatisticas"><BarChart3 className="h-4 w-4" /></Link></Button>
            <Button variant="outline" onClick={toggle} className="shrink-0 px-2 sm:px-3" aria-label="Plantão noturno" aria-pressed={dark} title="Plantão noturno">
              {dark ? <Sun className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
              <span className="hidden sm:inline">Plantão noturno</span>
            </Button>
          </div>
        </div>
        <nav aria-label="Telas" className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-3 sm:px-6">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: true }}
              className="shrink-0 border-b-2 border-transparent px-3 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground sm:px-4"
              activeProps={{ className: "!border-accent !text-primary" }}>
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
      <QuickNote />
    </div>
  );
}

function MinimizedTimers() {
  const s = useTimers();
  const path = useLocation({ select: (l) => l.pathname });
  const navigate = useNavigate();
  const list = Object.values(s.timers).filter((e) => isActive(e) && e.page !== path);
  if (!list.length) return null;
  return (
    <div aria-label="Timers minimizados" className="flex max-w-[20vw] gap-1.5 overflow-x-auto sm:max-w-[25vw]">
      {list.map((e) => (
        <div key={e.id} className={`flex shrink-0 items-center gap-1 rounded-md border bg-secondary py-0.5 pl-2 pr-0.5 text-xs ${e.ringing ? "text-destructive" : ""}`}>
          <Button variant="ghost" onClick={() => navigate({ to: e.page as "/" })} title={`Abrir ${e.label}`} className="h-6 gap-1.5 px-0 text-xs text-inherit">
            <span className="max-w-24 truncate font-medium">{groupNames(e.label).join(", ")}</span>
            <span className="flex flex-col items-start leading-tight">
              <span className={`tabular-nums ${e.ringing ? "text-destructive" : "text-muted-foreground"}`}>{fmt(remainingOf(e, s.now))}</span>
              <TimerEndTime endAt={e.endAt} className="text-[10px]" />
            </span>
          </Button>
          {e.ringing ? (
            <Button variant="ghost" size="sm" className="h-6 px-1.5 text-[11px] text-destructive" onClick={() => dismiss(e.id)}>Dispensar</Button>
          ) : e.endAt !== null ? (
            <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Pausar ${e.label}`} onClick={() => pause(e.id)}><Pause className="h-3 w-3" /></Button>
          ) : (
            <Button variant="ghost" size="icon" className="h-6 w-6" aria-label={`Continuar ${e.label}`} onClick={() => resume(e.id)}><Play className="h-3 w-3" /></Button>
          )}
        </div>
      ))}
    </div>
  );
}

export function FlashBanner({ text }: { text: string }) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
      <div className="rounded-md border border-accent/40 bg-card px-5 py-3 text-center text-sm font-semibold text-foreground shadow-sm">
        {text}
      </div>
    </div>
  );
}
