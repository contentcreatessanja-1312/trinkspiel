import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Smartphone } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Field';
import { joinRoom, useRoom } from '@/realtime/room';
import { onlineConfigured } from '@/realtime/transport';
import { safeStorage } from '@/lib/storage';

export default function Join() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const [code, setCode] = useState((params.get('code') ?? '').toUpperCase());
  const [name, setName] = useState(() => (safeStorage.getItem('pz-guest-name') as string | null) ?? '');
  const [error, setError] = useState<string | null>(null);
  const role = useRoom((s) => s.role);

  useEffect(() => {
    if (role === 'guest') nav('/gast', { replace: true });
  }, [role, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(c)) return setError('Der Code besteht aus 5 Buchstaben/Zahlen.');
    if (!name.trim()) return setError('Bitte gib deinen Namen ein.');
    safeStorage.setItem('pz-guest-name', name.trim());
    await joinRoom(c, name);
    nav('/gast');
  };

  return (
    <div>
      <PageHeader title="Runde beitreten" back="/" sub="Tritt mit deinem eigenen Handy einer Runde bei." />
      <Card>
        <Smartphone className="mx-auto mb-3 text-neon-cyan" size={44} />
        {!onlineConfigured() && (
          <p className="text-xs rounded-xl bg-amber-950/50 text-amber-100 p-3 mb-4">
            <b>Demo-Modus:</b> Ohne eingerichteten Online-Server kannst du nur Runden beitreten, die in einem anderen Tab dieses Browsers laufen.
          </p>
        )}
        <form className="grid gap-4" onSubmit={submit}>
          <div><Label>Beitrittscode</Label><Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="z. B. 7F3KQ" maxLength={8} className="text-2xl tracking-[0.3em] font-black text-center uppercase" autoCapitalize="characters" /></div>
          <div><Label>Dein Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Wie sollen dich die anderen sehen?" maxLength={24} /></div>
          {error && <p className="text-rose-300 text-sm font-semibold" role="alert">{error}</p>}
          <Button type="submit" size="lg" block>Beitreten</Button>
        </form>
      </Card>
    </div>
  );
}
