import { Link, useLocation, useNavigate } from "@tanstack/react-router";
import { MoonStar, Pause, Play, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import logo from "@/assets/logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { fmt, isMidnight, isNightHour, playLaugh, readCookie, writeCookie } from "@/lib/alarm";
import { useTaskWatcher } from "@/lib/tasks";
import { dismiss, isActive, pause, remainingOf, resume, useTimers } from "@/lib/timer-store";

const NAV = [
  { to: "/", label: "Resultados pânico" },
  { to: "/testes-rapidos", label: "Testes rápidos" },
  { to: "/corantes", label: "Corantes" },
  { to: "/tarefas", label: "Tarefas" },
  { to: "/calculadora", label: "Calculadora" },
  { to: "/ramais", label: "Ramais" },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(isNightHour(new Date()) || readCookie("panico_dark", false)); }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const toggle = () => { setDark(!dark); writeCookie("panico_dark", !dark); };
  useTaskWatcher();
  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date(), key = d.toLocaleDateString("sv-SE");
      if (isMidnight(d) && localStorage.getItem("midnight_laugh") !== key) { localStorage.setItem("midnight_laugh", key); playLaugh(); }
    }, 1000);
    return () => clearInterval(id);
  }, []);
  const s = useTimers();

  return (
    <div className="min-h-screen bg-background">
      {s.flash && <FlashBanner text={s.flash} />}
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-2 px-4 py-5 sm:gap-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3 sm:gap-4">
            <img src={logo.url} alt="Alliança" className="h-10 w-auto shrink-0 dark:brightness-0 dark:invert sm:h-12" />
            <div className="min-w-0 border-l pl-3 sm:pl-4">
              <h1 className="text-lg font-bold text-primary sm:text-xl">Núcleo Técnico Hospitalar</h1>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <MinimizedTimers />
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
    <div aria-label="Timers minimizados" className="flex max-w-[45vw] gap-1.5 overflow-x-auto">
      {list.map((e) => (
        <div key={e.id} className={`flex shrink-0 items-center gap-1 rounded-md border bg-secondary py-0.5 pl-2 pr-0.5 text-xs ${e.ringing ? "animate-panic border-destructive" : ""}`}>
          <button type="button" onClick={() => navigate({ to: e.page as "/" })} title={`Abrir ${e.label}`} className="flex items-center gap-1.5">
            <span className="max-w-24 truncate font-medium">{e.label}</span>
            <span className="tabular-nums text-muted-foreground">{fmt(remainingOf(e, s.now))}</span>
          </button>
          {e.ringing ? (
            <Button variant="destructive" size="sm" className="h-6 px-1.5 text-[11px]" onClick={() => dismiss(e.id)}>Dispensar</Button>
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
    <div className="fixed inset-x-0 top-24 z-50 flex justify-center px-4">
      <div className="animate-panic rounded-lg bg-destructive px-10 py-6 text-center text-2xl font-bold text-destructive-foreground shadow-2xl sm:text-4xl">
        {text}
      </div>
    </div>
  );
}
