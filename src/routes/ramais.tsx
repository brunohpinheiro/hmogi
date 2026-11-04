import { createFileRoute } from "@tanstack/react-router";
import { Phone, Search } from "lucide-react";
import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { RAMAIS, searchRamais } from "@/lib/ramais";

export const Route = createFileRoute("/ramais")({
  head: () => ({
    meta: [
      { title: "Ramais — Núcleo Técnico Hospitalar" },
      { name: "description", content: "Lista de ramais por setor com busca aproximada." },
      { property: "og:title", content: "Ramais — Núcleo Técnico Hospitalar" },
      { property: "og:description", content: "Lista de ramais por setor com busca aproximada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

function Page() {
  const [q, setQ] = useState("");
  const list = searchRamais(q);
  return (
    <AppShell>
      <main className="mx-auto max-w-3xl space-y-4 px-6 py-8">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar setor..." aria-label="Buscar setor"
            className="w-full rounded-lg border bg-card py-3 pl-10 pr-3 text-base shadow-sm outline-none focus:border-accent" />
        </label>
        {RAMAIS.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">Nenhum ramal cadastrado ainda.</p>
        ) : list.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">Nenhum setor encontrado.</p>
        ) : (
          <ul className="divide-y rounded-lg border bg-card shadow-sm">
            {list.map((r) => (
              <li key={r.setor + r.ramal} className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="font-medium">{r.setor}</span>
                <span className="flex items-center gap-1.5 font-timer text-lg tabular-nums text-primary"><Phone className="h-4 w-4" />{r.ramal}</span>
              </li>
            ))}
          </ul>
        )}
      </main>
    </AppShell>
  );
}
