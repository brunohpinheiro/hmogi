import { z } from 'zod';

export const lotSchema = z.object({
  id: z.string().uuid().optional(),
  teste: z.string().trim().max(100),
  lote: z.string().trim().max(100),
  validade: z.string().refine(value => {
    if (value === '') return true;
    if (!/^\d{2}\/\d{2}\/\d{4}$/.test(value)) return false;
    const [day, month, year] = value.split('/').map(Number);
    if (day === undefined || month === undefined || year === undefined || year < 1900) return false;
    const date = new Date(year, month - 1, day);
    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }, 'Validade inválida: use dd/mm/aaaa.'),
});
export const lotsSchema = z.array(lotSchema).max(100);
export type LotRow = z.infer<typeof lotSchema>;
export const LOTS_KEY = ['quick-test-lots'] as const;
export const LEGACY_LOTS_COOKIE = 'testes_lotes_v1';
