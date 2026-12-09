import { createClient } from '@supabase/supabase-js';
import { describe, expect, it } from 'vitest';

const url = process.env['LOTS_TEST_URL'];
const key = process.env['LOTS_TEST_KEY'];
const token = process.env['LOTS_TEST_TOKEN'];
const admin = process.env['LOTS_TEST_ADMIN'] === 'true';
const enabled = Boolean(url && key && token);
describe.skipIf(!enabled)('lot database permissions', () => {
  function client(authenticated: boolean) {
    if (!url || !key || !token) throw new Error('Integration credentials required');
    return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false }, global: { headers: authenticated ? { Authorization: `Bearer ${token}` } : {} } });
  }
  it('allows shared reading without a session', async () => {
    const result = await client(false).from('quick_test_lots').select('id,teste,lote,validade');
    expect(result.error).toBeNull();
    expect(Array.isArray(result.data)).toBe(true);
  });
  it('denies anonymous writes', async () => {
    const result = await client(false).from('quick_test_lots').insert({ teste: 'UNAUTHORIZED' });
    expect(result.error).not.toBeNull();
  });
  it('denies self-assignment of administrative permission', async () => {
    const db = client(true);
    const { data } = await db.auth.getUser(token);
    if (!data.user) throw new Error('Missing authenticated user');
    const result = await db.from('user_roles').insert({ user_id: data.user.id, role: 'admin' });
    expect(result.error).not.toBeNull();
  });
  it.skipIf(admin)('denies writes for authenticated non-administrators', async () => {
    const result = await client(true).rpc('save_quick_test_lots', { _rows: [] });
    expect(result.error?.code).toBe('42501');
  });
  it.skipIf(!admin)('lets administrators create, edit and delete only the test row', async () => {
    const db = client(true);
    const inserted = await db.from('quick_test_lots').insert({ teste: 'INTEGRATION TEST', lote: 'TEMP', validade: '09/12/2026', position: 99 }).select('id').single();
    expect(inserted.error).toBeNull();
    const id = inserted.data?.id;
    if (!id) throw new Error('Test row not created');
    try {
      const value = "x'); DROP TABLE quick_test_lots; --";
      const updated = await db.from('quick_test_lots').update({ lote: value }).eq('id', id);
      expect(updated.error).toBeNull();
      const read = await db.from('quick_test_lots').select('lote').eq('id', id).single();
      expect(read.data?.lote).toBe(value);
      expect(read.error).toBeNull();
    } finally {
      const removed = await db.from('quick_test_lots').delete().eq('id', id);
      expect(removed.error).toBeNull();
    }
  });
});
