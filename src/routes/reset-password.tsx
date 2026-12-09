import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { AppShell } from '@/components/AppShell';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export const Route = createFileRoute('/reset-password')({
  head: () => ({ meta: [
    { title: 'Redefinir senha — Núcleo Técnico Hospitalar' },
    { name: 'description', content: 'Redefinição de senha de acesso administrativo aos lotes de testes rápidos.' },
    { property: 'og:title', content: 'Redefinir senha — Núcleo Técnico Hospitalar' },
    { property: 'og:description', content: 'Redefinição de senha de acesso administrativo aos lotes de testes rápidos.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }), component: ResetPassword,
});
function ResetPassword() {
  const [valid, setValid] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => {
    const recovery = new URLSearchParams(window.location.hash.slice(1)).get('type') === 'recovery';
    if (!recovery) { setMessage('Abra o link de recuperação enviado ao seu e-mail.'); return; }
    void supabase.auth.getUser().then(({ data }) => { setValid(Boolean(data.user)); if (!data.user) setMessage('Link inválido ou expirado. Solicite outro link.'); });
  }, []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!valid) return;
    if (password !== confirmation) { setMessage('As senhas não coincidem.'); return; }
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) { setMessage('Não foi possível redefinir a senha. Solicite um novo link.'); return; }
    setPassword(''); setConfirmation(''); setDone(true); setMessage('Senha atualizada.');
  }
  return <AppShell><main className="mx-auto max-w-md px-4 py-10"><h2 className="mb-6 text-xl font-semibold">Redefinir senha</h2>{message && <p role="status" className="mb-4 text-sm">{message}</p>}{valid && !done && <form onSubmit={submit} className="grid gap-4"><label className="grid gap-1 text-sm">Nova senha<Input type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e => setPassword(e.target.value)} /></label><label className="grid gap-1 text-sm">Confirmar senha<Input type="password" autoComplete="new-password" minLength={8} required value={confirmation} onChange={e => setConfirmation(e.target.value)} /></label><Button disabled={busy} type="submit">{busy ? 'Salvando…' : 'Salvar senha'}</Button></form>}<Button asChild variant="ghost" className="mt-4"><Link to="/testes-rapidos">Voltar aos testes rápidos</Link></Button></main></AppShell>;
}
