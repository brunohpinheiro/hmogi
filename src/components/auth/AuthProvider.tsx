import { createContext, useContext, useEffect, type ReactNode } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

type Identity = { id: string; email: string; isAdmin: boolean };
const AuthContext = createContext<{ identity: Identity | null; loading: boolean }>({ identity: null, loading: true });
export function AuthProvider({ children }: { children: ReactNode }) {
  const client = useQueryClient();
  const auth = useQuery({ queryKey: ['auth-identity'], retry: false, queryFn: async (): Promise<Identity | null> => {
    const { data, error } = await supabase.auth.getUser();
    if (error || !data.user) return null;
    const role = await supabase.rpc('has_role', { _user_id: data.user.id, _role: 'admin' });
    return { id: data.user.id, email: data.user.email ?? '', isAdmin: !role.error && role.data === true };
  } });
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange(event => {
      if (!['SIGNED_IN', 'SIGNED_OUT', 'USER_UPDATED', 'PASSWORD_RECOVERY'].includes(event)) return;
      if (event === 'SIGNED_OUT') client.setQueryData(['auth-identity'], null);
      else void client.invalidateQueries({ queryKey: ['auth-identity'] });
    });
    return () => data.subscription.unsubscribe();
  }, [client]);
  return <AuthContext.Provider value={{ identity: auth.data ?? null, loading: auth.isPending }}>{children}</AuthContext.Provider>;
}
export function useLotAuth() { return useContext(AuthContext); }
