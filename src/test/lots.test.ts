import { describe, expect, it } from 'vitest';
import { lotsSchema } from '@/lib/lots';
describe('shared lot validation', () => {
  it('accepts the test, lot and expiry fields', () => {
    expect(lotsSchema.parse([{ teste: 'COVID', lote: 'AB123', validade: '09/12/2026' }])).toEqual([{ teste: 'COVID', lote: 'AB123', validade: '09/12/2026' }]);
  });
  it('rejects impossible dates', () => {
    expect(lotsSchema.safeParse([{ teste: 'VSR', lote: '', validade: '31/02/2026' }]).success).toBe(false);
  });
  it('allows blank expiry while rejecting partial dates', () => {
    expect(lotsSchema.safeParse([{ teste: 'VSR', lote: '', validade: '' }]).success).toBe(true);
    expect(lotsSchema.safeParse([{ teste: 'VSR', lote: '', validade: '09/12' }]).success).toBe(false);
  });
});
