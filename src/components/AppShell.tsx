import { Link } from "@tanstack/react-router";
import { MoonStar, Sun } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import logo from "@/assets/logo.png.asset.json";
import { readCookie, writeCookie } from "@/lib/alarm";

const NAV = [
  { to: "/", label: "Resultados pânico" },
  { to: "/testes-rapidos", label: "Testes rápidos" },
  { to: "/corantes", label: "Corantes" },
] as const;

export function AppShell({ subtitle, children }: { subtitle: string; children: ReactNode }) {
  const [dark, setDark] = useState(false);
  useEffect(() => { setDark(readCookie("panico_dark", false)); }, []);
  useEffect(() => { document.documentElement.classList.toggle("dark", dark); }, [dark]);
  const toggle = () => { setDark(!dark); writeCookie("panico_dark", !dark); };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-6 py-5">
          <div className="flex items-center gap-4">
            <img src={logo.url} alt="Alliança" className="h-12 w-auto dark:brightness-0 dark:invert" />
            <div className="border-l pl-4">
              <h1 className="font-serif text-lg font-bold text-primary sm:text-xl">Hospital Ipiranga (Mogi das Cruzes)</h1>
              <p className="text-sm uppercase tracking-widest text-muted-foreground">{subtitle}</p>
            </div>
          </div>
          <button
            onClick={toggle}
            className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm font-medium text-foreground hover:bg-muted"
            aria-label="Alternar modo noturno"
          >
            {dark ? <Sun className="h-4 w-4" /> : <MoonStar className="h-4 w-4" />}
            <span className="hidden sm:inline">{dark ? "Modo diurno" : "Modo noturno"}</span>
          </button>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-6">
          {NAV.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: true }}
              className="border-b-2 border-transparent px-4 py-2.5 text-sm font-medium text-muted-foreground hover:text-foreground"
              activeProps={{ className: "!border-accent !text-primary" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      {children}
    </div>
  );
}

export function FlashBanner({ text }: { text: string }) {
  return (
    <div className="fixed inset-x-0 top-24 z-50 flex justify-center px-4">
      <div className="animate-panic rounded-lg bg-destructive px-10 py-6 text-center font-serif text-2xl font-bold text-destructive-foreground shadow-2xl sm:text-4xl">
        {text}
      </div>
    </div>
  );
}
