import { createFileRoute } from "@tanstack/react-router";
import { Phone, Search } from "lucide-react";
import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { GRUPOS_RAMAIS, RAMAIS, searchRamais } from "@/lib/ramais";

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

const chips = (ramal: string) => ramal.split("/").map((s) => s.trim()).filter(Boolean);

function Row({ setor, ramal }: { setor: string; ramal: string }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2.5">
      <span className="text-sm font-medium leading-snug">{setor}</span>
      <span className="flex flex-wrap items-center justify-end gap-1.5">
        {chips(ramal).map((r) => (
          <span
            key={r}
            className="inline-flex items-center gap-1 rounded-md bg-primary/10 px-2 py-0.5 font-timer text-sm tabular-nums text-primary"
          >
            <Phone className="h-3 w-3" />
            {r}
          </span>
        ))}
      </span>
    </li>
  );
}

function Page() {
  const [q, setQ] = useState("");
  const list = useMemo(() => searchRamais(q), [q]);
  const buscando = q.trim().length > 0;
  const grupos = useMemo(
    () => GRUPOS_RAMAIS.map((g) => ({ g, itens: list.filter((r) => r.grupo === g) })).filter((x) => x.itens.length),
    [list],
  );

  return (
    <AppShell>
      <main className="mx-auto max-w-3xl space-y-4 px-6 py-8">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar setor ou ramal..."
            aria-label="Buscar setor ou ramal"
            className="w-full rounded-lg border bg-card py-3 pl-10 pr-3 text-base shadow-sm outline-none focus:border-accent"
          />
        </label>

        {buscando && (
          <p className="text-xs text-muted-foreground">
            {list.length === 1 ? "1 setor encontrado" : `${list.length} setores encontrados`}
          </p>
        )}

        {RAMAIS.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">Nenhum ramal cadastrado ainda.</p>
        ) : list.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground">Nenhum setor encontrado.</p>
        ) : (
          <div className="space-y-4">
            {grupos.map(({ g, itens }) => (
              <section key={g} className="overflow-hidden rounded-lg border bg-card shadow-sm">
                <h2 className="border-b bg-primary/5 px-4 py-2 text-xs font-semibold uppercase tracking-wider text-primary">
                  {g}
                </h2>
                <ul className="divide-y">
                  {itens.map((r) => (
                    <Row key={r.setor + r.ramal} setor={r.setor} ramal={r.ramal} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </main>
    </AppShell>
  );
}
