// Urinalysis counters and Neubauer calculator: pure, browser-safe helpers.
export type CounterKind = "numero" | "cruz" | "lista";
export type Counter = { id: string; name: string; key: string; kind: CounterKind; value: number; items?: string[] };

export const URINE_DEFAULTS: Counter[] = [
  { id: "u-leucocitos", name: "Leucócitos", key: "1", kind: "numero", value: 0 },
  { id: "u-hemacias", name: "Hemácias", key: "2", kind: "numero", value: 0 },
  { id: "u-epiteliais", name: "Células epiteliais", key: "3", kind: "cruz", value: 0 },
  { id: "u-bacterias", name: "Bactérias", key: "4", kind: "cruz", value: 0 },
];

const CROSS = ["", "+ (Raras)", "++ (Moderadas)", "+++ (Numerosas)"];
export const resetCounters = (counters: Counter[]): Counter[] => counters.map((c) => ({ ...c, value: 0 }));

/** One press: numbers count up, crosses stop at +++, lists step to the next item (wrapping). */
export function bump(c: Counter): Counter {
  if (c.kind === "cruz") return { ...c, value: Math.min(3, c.value + 1) };
  if (c.kind === "lista") { const n = c.items?.length ?? 0; return { ...c, value: n ? (c.value + 1) % n : 0 }; }
  return { ...c, value: c.value + 1 };
}

export function display(c: Counter): string {
  if (c.kind === "cruz") return CROSS[c.value] || "—";
  if (c.kind === "lista") return c.items?.[c.value] ?? "—";
  return String(c.value);
}

export const CHAMBER_VOLUME = 0.0001;
/** Cells/mL = cells × final volume ÷ (initial volume × 0.0001 mL counted in one Neubauer quadrant). */
export function cellsPerMl(cells: number, initialMl: number, finalMl: number): number | null {
  if (!(initialMl > 0) || !(finalMl > 0) || !(cells >= 0)) return null;
  return (finalMl / (initialMl * CHAMBER_VOLUME)) * cells;
}
