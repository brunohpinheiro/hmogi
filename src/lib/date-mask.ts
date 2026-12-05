/** Formats typed text into a DD/MM/AAAA mask, clamping day (1-31) and month (1-12). */
export function maskDate(raw: string): string {
  const d = raw.replace(/\D/g, "").slice(0, 8);
  if (!d) return "";
  const dd = d.slice(0, 2);
  const mm = d.slice(2, 4);
  const yy = d.slice(4, 8);
  const day = dd.length < 2 ? dd : String(Math.min(parseInt(dd, 10) || 1, 31)).padStart(2, "0");
  const month = mm.length < 2 ? mm : String(Math.min(parseInt(mm, 10) || 1, 12)).padStart(2, "0");
  let out = day;
  if (d.length > 2) out += "/" + month;
  if (d.length > 4) out += "/" + yy;
  return out;
}
