import { Plus, X, Save, Pencil, Download } from "lucide-react";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { readCookie } from "@/lib/alarm";
import { maskDate } from "@/lib/date-mask";
import { supabase } from "@/integrations/supabase/client";
import { LEGACY_LOTS_COOKIE, LOTS_KEY, lotsSchema, type LotRow } from "@/lib/lots";
import { useLotAuth } from "@/components/auth/AuthProvider";
import { AccountAccess } from "@/components/auth/AccountAccess";

/** Shared lots: database policies enforce administrator-only writes. */
export function LotTable() {
  const { identity } = useLotAuth();
  const client = useQueryClient();
  const query = useQuery({ queryKey: LOTS_KEY, refetchInterval: 30000, queryFn: async () => {
    const { data, error } = await supabase.from("quick_test_lots").select("id,teste,lote,validade,position").order("position");
    if (error) throw error;
    return data;
  } });
  const [draft, setDraft] = useState<LotRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const editing = Boolean(identity?.isAdmin && draft !== null);
  const rows = editing ? draft ?? [] : query.data ?? [];
  const set = (i: number, p: Partial<LotRow>) => setDraft(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  async function save() {
    if (!identity?.isAdmin || draft === null) return;
    const parsed = lotsSchema.safeParse(draft);
    if (!parsed.success) { setMessage("Confira as validades (dd/mm/aaaa) e os campos, com até 100 caracteres."); return; }
    setBusy(true); setMessage("");
    try {
      const { error } = await supabase.rpc("save_quick_test_lots", { _rows: parsed.data.map(row => ({ ...row, id: row.id ?? crypto.randomUUID() })) });
      if (error) throw error;
      setDraft(null); await client.invalidateQueries({ queryKey: LOTS_KEY }); setMessage("Lotes salvos.");
    } catch { setMessage("Não foi possível salvar. Verifique a conexão e a permissão administrativa."); }
    finally { setBusy(false); }
  }
  function importLocal() {
    const local = lotsSchema.safeParse(readCookie<unknown>(LEGACY_LOTS_COOKIE, null));
    if (!local.success) { setMessage("Nenhuma tabela local válida encontrada neste navegador."); return; }
    if (!window.confirm("Substituir o rascunho pelos lotes deste navegador? A tabela compartilhada só mudará após salvar.")) return;
    setDraft(local.data); setMessage("Dados locais carregados para revisão.");
  }
  const cell = "w-full min-w-0 bg-transparent px-2 py-3 text-sm outline-hidden focus:bg-muted";
  return (
    <section className="rounded-lg border bg-card p-4 shadow-sm" aria-label="Lotes">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-semibold">Lotes e validades</h3><AccountAccess /></div>
      {query.isPending && <p role="status" className="py-3 text-sm text-muted-foreground">Carregando lotes…</p>}
      {query.isError && <div role="alert" className="py-3 text-sm text-destructive">Não foi possível carregar os lotes. <Button variant="ghost" size="sm" onClick={() => query.refetch()}>Tentar novamente</Button></div>}
      <table className="w-full table-fixed border-collapse text-sm">
        <thead><tr className="text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="w-[30%] px-2 pb-3">Teste</th><th className="px-2 pb-3">Lote</th><th className="w-[35%] px-2 pb-3">Validade</th>{editing && <th className="w-7" />}</tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              <td><input readOnly={!editing || busy} maxLength={100} aria-label={`Teste linha ${i + 1}`} className={`${cell} font-medium`} value={r.teste} onChange={(e) => set(i, { teste: e.target.value })} /></td>
              <td><input readOnly={!editing || busy} maxLength={100} aria-label={`Lote linha ${i + 1}`} className={cell} value={r.lote} onChange={(e) => set(i, { lote: e.target.value })} /></td>
              <td><input readOnly={!editing || busy} aria-label={`Validade linha ${i + 1}`} className={cell} value={r.validade} placeholder="dd/mm/aaaa" inputMode="numeric" onChange={(e) => set(i, { validade: maskDate(e.target.value) })} /></td>
              {editing && <td><Button disabled={busy} variant="ghost" size="icon" aria-label={`Remover linha ${i + 1}`} className="h-7 w-7 text-muted-foreground" onClick={() => setDraft(rows.filter((_, j) => j !== i))}><X className="h-3 w-3" /></Button></td>}
            </tr>
          ))}
        </tbody>
      </table>
      {!query.isPending && !query.isError && !rows.length && <p className="py-3 text-sm text-muted-foreground">Nenhum lote cadastrado.</p>}
      {identity?.isAdmin && <div className="mt-3 flex flex-wrap gap-2">{editing ? <><Button disabled={busy} size="sm" onClick={save}><Save className="h-4 w-4" />{busy ? "Salvando…" : "Salvar lotes"}</Button><Button disabled={busy} variant="ghost" size="sm" onClick={() => { setDraft(null); setMessage(""); }}>Cancelar</Button><Button disabled={busy || rows.length >= 100} variant="ghost" size="sm" onClick={() => setDraft([...rows, { teste: "", lote: "", validade: "" }])}><Plus className="h-4 w-4" />Adicionar linha</Button></> : <Button disabled={query.isPending || query.isError} variant="outline" size="sm" onClick={() => { setDraft(rows.map(({ teste, lote, validade, ...rest }) => ({ teste, lote, validade, ...('id' in rest && typeof rest.id === 'string' ? { id: rest.id } : {}) }))); setMessage(""); }}><Pencil className="h-4 w-4" />Editar lotes</Button>}<Button disabled={busy} variant="ghost" size="sm" onClick={importLocal}><Download className="h-4 w-4" />Importar deste navegador</Button></div>}
      {message && <p role="status" className="mt-3 text-xs text-muted-foreground">{message}</p>}
    </section>
  );
}
