import { Plus, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { readCookie, writeCookie } from "@/lib/alarm";
import { maskDate } from "@/lib/date-mask";

type Row = { teste: string; lote: string; validade: string };
const COOKIE = "testes_lotes_v1";
const DEFAULTS: Row[] = ["INFLUENZA", "COVID", "VSR", "STREP", "NS1"].map((teste) => ({ teste, lote: "", validade: "" }));

/** Small test/lot/expiry table kept in a browser cookie. */
export function LotTable() {
  const [rows, setRows] = useState<Row[]>(DEFAULTS);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { setRows(readCookie(COOKIE, DEFAULTS)); setLoaded(true); }, []);
  useEffect(() => { if (loaded) writeCookie(COOKIE, rows); }, [rows, loaded]);
  const set = (i: number, p: Partial<Row>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  const cell = "w-full min-w-0 bg-transparent px-2 py-3 text-sm outline-hidden focus:bg-muted";
  return (
    <section className="rounded-lg border bg-card p-4 shadow-sm" aria-label="Lotes">
      <table className="w-full table-fixed border-collapse text-sm">
        <thead><tr className="text-left text-xs uppercase tracking-wide text-muted-foreground"><th className="w-[30%] px-2 pb-3">Teste</th><th className="px-2 pb-3">Lote</th><th className="w-[35%] px-2 pb-3">Validade</th><th className="w-7" /></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} className="border-t">
              <td><input aria-label={`Teste linha ${i + 1}`} className={`${cell} font-medium`} value={r.teste} onChange={(e) => set(i, { teste: e.target.value })} /></td>
              <td><input aria-label={`Lote linha ${i + 1}`} className={cell} value={r.lote} onChange={(e) => set(i, { lote: e.target.value })} /></td>
              <td><input aria-label={`Validade linha ${i + 1}`} className={cell} value={r.validade} placeholder="dd/mm/aaaa" inputMode="numeric" onChange={(e) => set(i, { validade: maskDate(e.target.value) })} /></td>
              <td><Button variant="ghost" size="icon" aria-label={`Remover linha ${i + 1}`} className="h-7 w-7 text-muted-foreground" onClick={() => setRows(rows.filter((_, j) => j !== i))}><X className="h-3 w-3" /></Button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <Button variant="ghost" size="sm" className="mt-3" onClick={() => setRows([...rows, { teste: "", lote: "", validade: "" }])}><Plus className="h-4 w-4" /> Adicionar linha</Button>
    </section>
  );
}
