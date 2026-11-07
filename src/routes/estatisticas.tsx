import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/AppShell";
import { byHour, byName, byWeekday, namesOf, loadStats, type StatEvent } from "@/lib/stats";

export const Route = createFileRoute("/estatisticas")({
  head: () => ({ meta: [
    { title: "Estatísticas — Núcleo Técnico Hospitalar" },
    { name: "description", content: "Histórico de timers dispensados por nome, duração, dia da semana e horário." },
    { property: "og:title", content: "Estatísticas — Núcleo Técnico Hospitalar" },
    { property: "og:description", content: "Histórico de timers dispensados por nome, duração, dia da semana e horário." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  component: Statistics,
});

function Statistics() {
  const [events, setEvents] = useState<StatEvent[]>([]);
  const [period, setPeriod] = useState("all");
  useEffect(() => { setEvents(loadStats()); }, []);
  const filtered = period === "all" ? events : events.filter((e) => e.at >= Date.now() - Number(period) * 86400000);
  const rows = byName(filtered);
  const count = rows.reduce((n, r) => n + r.count, 0);
  const minutes = rows.reduce((n, r) => n + r.minutes, 0);
  return <AppShell><main className="mx-auto max-w-5xl space-y-8 px-6 py-8">
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Estatísticas</h2><select aria-label="Período" value={period} onChange={(e) => setPeriod(e.target.value)} className="rounded-md border bg-background px-3 py-2 text-sm"><option value="all">Todo o histórico</option><option value="7">Últimos 7 dias</option><option value="30">Últimos 30 dias</option></select></div>
    <div className="grid grid-cols-2 gap-6 border-y py-5 sm:grid-cols-4">{[["Timers dispensados", count], ["Tempo total (min)", minutes], ["Tipos", rows.length], ["Mais frequente", rows[0]?.name ?? "—"]].map(([label, value]) => <div key={label}><p className="text-xs text-muted-foreground">{label}</p><p className="mt-1 break-words text-2xl font-semibold text-primary">{value}</p></div>)}</div>
    {!filtered.length ? <p className="py-8 text-center text-muted-foreground">Nenhum timer dispensado neste período.</p> : <>
      <section><h3 className="mb-4 font-semibold">Por tipo de timer</h3><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-muted-foreground"><tr><th className="py-3">Nome</th><th className="px-3 py-3 text-right">Dispensados</th><th className="py-3 text-right">Tempo (min)</th></tr></thead><tbody>{rows.map((r) => <tr key={r.name} className="border-b"><td className="py-3">{r.name}</td><td className="px-3 text-right tabular-nums">{r.count}</td><td className="text-right tabular-nums">{r.minutes}</td></tr>)}</tbody></table></div></section>
      <div className="grid gap-8 md:grid-cols-2"><section><h3 className="mb-4 font-semibold">Dias da semana</h3><HistoryChart data={byWeekday(filtered)} nameKey="day" /></section><section><h3 className="mb-4 font-semibold">Horários</h3><HistoryChart data={byHour(filtered)} nameKey="hour" /></section></div>
      <section><h3 className="mb-4 font-semibold">Últimos dispensados</h3><ul className="divide-y">{filtered.slice(-10).reverse().map((e, i) => <li key={`${e.at}-${i}`} className="flex flex-wrap justify-between gap-2 py-3 text-sm"><span className="min-w-0 break-words font-medium">{namesOf(e.label).join(", ")}</span><span className="text-muted-foreground">{e.minutes} min · {new Date(e.at).toLocaleString("pt-BR")}</span></li>)}</ul></section>
    </>}
  </main></AppShell>;
}

function HistoryChart({ data, nameKey }: { data: { count: number }[]; nameKey: string }) {
  return <div className="h-64 w-full text-xs"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ left: -24, right: 8 }}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey={nameKey} stroke="var(--muted-foreground)" tickLine={false} /><YAxis allowDecimals={false} stroke="var(--muted-foreground)" tickLine={false} /><Tooltip contentStyle={{ background: "var(--card)", borderColor: "var(--border)", color: "var(--foreground)" }} cursor={{ fill: "var(--secondary)" }} /><Bar name="Dispensados" dataKey="count" fill="var(--accent)" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>;
}