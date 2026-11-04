import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { calc } from "@/lib/alarm";

export const Route = createFileRoute("/calculadora")({
  head: () => ({
    meta: [
      { title: "Calculadora — Núcleo Técnico Hospitalar" },
      { name: "description", content: "Calculadora simples de soma, subtração, multiplicação e divisão." },
      { property: "og:title", content: "Calculadora — Núcleo Técnico Hospitalar" },
      { property: "og:description", content: "Calculadora simples de soma, subtração, multiplicação e divisão." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Page,
});

const num = (s: string) => Number(s.replace(",", "."));
const show = (n: number) => String(Number(n.toPrecision(12))).replace(".", ",");

function Page() {
  const [disp, setDisp] = useState("0");
  const [acc, setAcc] = useState<number | null>(null);
  const [op, setOp] = useState<string | null>(null);
  const [fresh, setFresh] = useState(true);

  const digit = (d: string) => {
    if (d === "," && !fresh && disp.includes(",")) return;
    setDisp(fresh ? (d === "," ? "0," : d) : disp === "0" && d !== "," ? d : disp + d);
    setFresh(false);
  };
  const run = () => (acc !== null && op ? calc(acc, op, num(disp)) : num(disp));
  const operate = (o: string) => {
    const r = fresh && op ? acc : run();
    if (r === null) { setDisp("Erro"); setAcc(null); setOp(null); setFresh(true); return; }
    setAcc(r); setOp(o); setDisp(show(r)); setFresh(true);
  };
  const equals = () => { const r = run(); setDisp(r === null ? "Erro" : show(r)); setAcc(null); setOp(null); setFresh(true); };
  const clear = () => { setDisp("0"); setAcc(null); setOp(null); setFresh(true); };

  const h = useRef({ digit, operate, equals, clear, back: () => {} });
  h.current = { digit, operate, equals, clear, back: () => { if (fresh) return; setDisp(disp.length > 1 ? disp.slice(0, -1) : "0"); if (disp.length <= 1) setFresh(true); } };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key, c = h.current;
      if (/^[0-9]$/.test(k)) c.digit(k);
      else if (k === "," || k === ".") c.digit(",");
      else if (k === "+" || k === "-") c.operate(k);
      else if (k === "*" || k === "x") c.operate("×");
      else if (k === "/") c.operate("÷");
      else if (k === "Enter" || k === "=") c.equals();
      else if (k === "Escape" || k === "Delete") c.clear();
      else if (k === "Backspace") c.back();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", on);
    return () => window.removeEventListener("keydown", on);
  }, []);

  const keys = ["7", "8", "9", "÷", "4", "5", "6", "×", "1", "2", "3", "-", "0", ",", "=", "+"];
  return (
    <AppShell>
      <main className="mx-auto max-w-md px-6 py-8">
        <div className="rounded-xl border bg-card p-6 shadow-lg">
          <p className="text-right text-sm text-muted-foreground h-5">{acc !== null && op ? `${show(acc)} ${op}` : ""}</p>
          <output aria-label="Resultado" className="mb-4 block truncate text-right font-timer text-6xl tabular-nums text-primary">{disp}</output>
          <div className="grid grid-cols-4 gap-3">
            <Button variant="outline" className="col-span-4 h-12 text-base" onClick={clear}>Limpar</Button>
            {keys.map((k) => (
              <Button key={k} variant={"÷×-+".includes(k) ? "secondary" : k === "=" ? "default" : "outline"} className="h-16 text-2xl"
                onClick={() => (k === "=" ? equals() : "÷×-+".includes(k) ? operate(k) : digit(k))}>{k}</Button>
            ))}
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">Use também o teclado: números, + − * /, Enter, Backspace e Esc.</p>
        </div>
      </main>
    </AppShell>
  );
}
