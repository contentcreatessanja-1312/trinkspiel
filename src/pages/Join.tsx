import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Smartphone, UserPlus, UserX } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label } from '@/components/ui/Field';
import { Avatar } from '@/components/Avatar';
import { joinRoom, useRoom } from '@/realtime/room';
import { onlineConfigured } from '@/realtime/transport';
import { useProfiles, profileLabel, toCard } from '@/store/profiles';
import { cn } from '@/lib/cn';

/** 'neu' = neues Profil · 'gast' = ohne Profil · sonst Profil-ID */
type Choice = string;

export default function Join() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const profiles = useProfiles((s) => s.profiles);
  const createProfile = useProfiles((s) => s.create);
  const setMe = useProfiles((s) => s.setMe);
  const own = profiles.filter((p) => p.secret);
  const me = own.find((p) => p.isMe);
  const [code, setCode] = useState((params.get('code') ?? '').toUpperCase());
  const [choice, setChoice] = useState<Choice>(me?.id ?? (own.length ? '' : 'neu'));
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const role = useRoom((s) => s.role);

  useEffect(() => {
    if (role === 'guest') nav('/gast', { replace: true });
  }, [role, nav]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!/^[A-Z0-9]{4,8}$/.test(c)) return setError('Der Code besteht aus 5 Buchstaben/Zahlen.');
    if (!choice) return setError('Bitte wähle dein Profil, lege ein neues an oder tritt als Gast bei.');
    if ((choice === 'neu' || choice === 'gast') && !name.trim()) return setError('Bitte gib deinen Namen ein.');
    let profile = own.find((p) => p.id === choice);
    if (choice === 'neu') {
      profile = createProfile(name);
      if (!me) setMe(profile.id);
    }
    const displayName = profile?.name ?? name.trim();
    // Der geheime Schlüssel reist nur verschlüsselt zum Gastgeber und beweist, dass das Profil dir gehört.
    await joinRoom(c, displayName, profile?.secret ? { card: toCard(profile), secret: profile.secret } : null);
    nav('/gast');
  };

  return (
    <div>
      <PageHeader title="Runde beitreten" back="/" sub="Tritt mit deinem eigenen Handy einer Runde bei." />
      <Card>
        <Smartphone className="mx-auto mb-3 text-neon-cyan" size={44} />
        {!onlineConfigured() && (
          <p className="text-xs rounded-xl bg-amber-950/50 text-amber-100 p-3 mb-4">
            <b>Probemodus:</b> Ohne eingerichteten Verbindungsserver kannst du nur Runden beitreten, die in einem anderen Fenster dieses Browsers laufen.
          </p>
        )}
        <form className="grid gap-4" onSubmit={submit}>
          <div><Label>Beitrittscode</Label><Input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="z. B. 7F3KQ" maxLength={8} className="text-2xl tracking-[0.3em] font-black text-center uppercase" autoCapitalize="characters" /></div>

          <div>
            <Label>Wer bist du?</Label>
            <div className="grid gap-2">
              {own.map((p) => (
                <button type="button" key={p.id} onClick={() => setChoice(p.id)} className={cn('flex items-center gap-3 rounded-2xl border px-3 py-2 text-left', choice === p.id ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}>
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={36} />
                  <span className="flex-1 font-semibold">{profileLabel(p, profiles)}</span>
                  {p.isMe && <span className="text-xs text-neon-cyan">Ich</span>}
                </button>
              ))}
              <button type="button" onClick={() => setChoice('neu')} className={cn('flex items-center gap-3 rounded-2xl border px-3 py-3 text-left font-semibold', choice === 'neu' ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}>
                <UserPlus size={20} /> Neues Profil erstellen
              </button>
              <button type="button" onClick={() => setChoice('gast')} className={cn('flex items-center gap-3 rounded-2xl border px-3 py-3 text-left font-semibold', choice === 'gast' ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}>
                <UserX size={20} /> Als Gast (ohne Profil, nichts wird gespeichert)
              </button>
            </div>
          </div>

          {(choice === 'neu' || choice === 'gast') && (
            <div><Label>Dein Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Wie sollen dich die anderen sehen?" maxLength={24} autoFocus /></div>
          )}
          {error && <p className="text-rose-300 text-sm font-semibold" role="alert">{error}</p>}
          <Button type="submit" size="lg" block>Beitreten</Button>
          <p className="text-xs text-muted text-center">Profile sind durch einen geheimen Schlüssel auf deinem Handy geschützt – niemand kann dein Profil nur mit deinem Namen übernehmen.</p>
        </form>
      </Card>
    </div>
  );
}
