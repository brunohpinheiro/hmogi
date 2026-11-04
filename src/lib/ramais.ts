// Extension list (sector → phone extension). Filled from the hospital's PDF.
export type Ramal = { setor: string; ramal: string };
export const RAMAIS: Ramal[] = [];

const norm = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

/** Fuzzy score: substring match ranks first, then in-order subsequence; null when no match. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = norm(query), t = norm(text);
  if (!q) return 0;
  const i = t.indexOf(q);
  if (i >= 0) return i;
  let pos = 0, gaps = 0;
  for (const ch of q) {
    const j = t.indexOf(ch, pos);
    if (j < 0) return null;
    gaps += j - pos; pos = j + 1;
  }
  return 100 + gaps;
}

export function searchRamais(query: string, list: Ramal[] = RAMAIS) {
  return list
    .map((r) => ({ r, s: fuzzyScore(query, r.setor) }))
    .filter((x): x is { r: Ramal; s: number } => x.s !== null)
    .sort((a, b) => a.s - b.s || a.r.setor.localeCompare(b.r.setor))
    .map((x) => x.r);
}
