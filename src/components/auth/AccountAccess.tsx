import { useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { LogIn, LogOut } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { useLotAuth } from './AuthProvider';

export function AccountAccess() {
  const { identity, loading } = useLotAuth();
  const client = useQueryClient();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup' | 'reset'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); setBusy(true); setMessage('');
    try {
      if (mode === 'reset') {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
        if (error) throw error;
        setMessage('Se o e-mail estiver cadastrado, você receberá um link para redefinir a senha.');
      } else if (mode === 'signup') {
        const { error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        setPassword(''); setMessage('Confira seu e-mail para confirmar a conta. A permissão administrativa é concedida separadamente.');
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        await client.invalidateQueries({ queryKey: ['auth-identity'] });
        setPassword(''); setOpen(false);
      }
    } catch { setMessage(mode === 'login' ? 'Não foi possível entrar. Confira as credenciais e a confirmação do e-mail.' : 'Não foi possível concluir. Tente novamente em instantes.'); }
    finally { setBusy(false); }
  }
  async function signOut() {
    setBusy(true);
    await client.cancelQueries();
    client.clear();
    const { error } = await supabase.auth.signOut();
    if (error) setMessage('Não foi possível sair. Tente novamente.');
    setBusy(false);
  }
  return <>
    {identity ? <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground"><span className="break-all">{identity.isAdmin ? 'Administrador' : 'Sem permissão de edição'} · {identity.email}</span><Button variant="ghost" size="sm" disabled={busy} onClick={signOut}><LogOut className="h-3 w-3" />Sair</Button></div> : <Button variant="ghost" size="sm" disabled={loading} onClick={() => { setOpen(true); setMessage(''); }}><LogIn className="h-4 w-4" />Acesso administrativo</Button>}
    {!open && message && identity && <p role="status" className="text-xs text-destructive">{message}</p>}
    <Dialog open={open} onOpenChange={value => { setOpen(value); setPassword(''); }}><DialogContent className="max-w-sm"><DialogHeader><DialogTitle>{mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Recuperar senha' : 'Acesso administrativo'}</DialogTitle><DialogDescription>{mode === 'signup' ? 'Uma nova conta não recebe permissão administrativa automaticamente.' : 'Núcleo Técnico Hospitalar'}</DialogDescription></DialogHeader>
      <form className="grid gap-4" onSubmit={submit}><label className="grid gap-1 text-sm">E-mail<Input type="email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} /></label>
        {mode !== 'reset' && <label className="grid gap-1 text-sm">Senha<Input type="password" autoComplete={mode === 'signup' ? 'new-password' : 'current-password'} required minLength={mode === 'signup' ? 8 : 1} value={password} onChange={e => setPassword(e.target.value)} /></label>}
        {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
        <Button type="submit" disabled={busy}>{busy ? 'Aguarde…' : mode === 'signup' ? 'Criar conta' : mode === 'reset' ? 'Enviar link' : 'Entrar'}</Button>
        <div className="flex flex-wrap gap-2">{mode !== 'login' && <Button type="button" variant="ghost" size="sm" onClick={() => { setMode('login'); setMessage(''); }}>Voltar ao login</Button>}{mode === 'login' && <><Button type="button" variant="ghost" size="sm" onClick={() => { setMode('reset'); setMessage(''); }}>Esqueci minha senha</Button><Button type="button" variant="ghost" size="sm" onClick={() => { setMode('signup'); setMessage(''); }}>Criar conta</Button></>}</div>
      </form>
    </DialogContent></Dialog>
  </>;
}
