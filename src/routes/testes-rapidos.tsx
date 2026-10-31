import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { ClockTimer } from "@/components/ClockTimer";
import { readCookie, writeCookie, type TimerCfg } from "@/lib/alarm";

export const Route = createFileRoute("/testes-rapidos")({
  head: () => ({
    meta: [
      { title: "Testes rápidos — Hospital Ipiranga" },
      { name: "description", content: "Timers padronizados de 5, 10, 15 e 60 minutos para testes rápidos." },
      { property: "og:title", content: "Testes rápidos — Hospital Ipiranga" },
      { property: "og:description", content: "Timers padronizados de 5, 10, 15 e 60 minutos para testes rápidos." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const DEFAULTS: TimerCfg[] = [5, 10, 15, 60].map((m) => ({ minutes: m, sound: "bip", repeat: false }));
const COOKIE = "panico_rapidos";

function Page() {
  const [list, setList] = useState<TimerCfg[]>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setList(readCookie(COOKIE, DEFAULTS)); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, list); }, [list, loaded]);

  return (
    <AppShell subtitle="Testes rápidos">
      <main className="mx-auto grid max-w-5xl gap-5 px-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((c, i) => (
          <ClockTimer key={i} label={`Timer ${i + 1}`} cfg={c} onChange={(n) => setList(list.map((x, j) => (j === i ? n : x)))} />
        ))}
      </main>
    </AppShell>
  );
}
