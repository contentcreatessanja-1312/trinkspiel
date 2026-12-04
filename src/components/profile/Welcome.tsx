import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { KeyRound, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input, Label, TextArea } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { AvatarPicker } from '@/components/profile/AvatarPicker';
import { Avatar } from '@/components/Avatar';
import { useProfiles } from '@/store/profiles';
import { PLAYER_COLORS } from '@/lib/colors';
import { safeStorage } from '@/lib/storage';

const DONE_KEY = 'pz-welcome-done';

/**
 * Erster Start: fragt nach dem Namen und legt das eigene Spielerprofil an.
 * Erscheint nur, solange es auf diesem Gerät kein eigenes Profil gibt und niemand „Als Gast weiter“ gewählt hat.
 */
export function Welcome() {
  const loc = useLocation();
  const own = useProfiles((s) => s.profiles.some((p) => p.secret));
  const create = useProfiles((s) => s.create);
  const setMe = useProfiles((s) => s.setMe);
  const restore = useProfiles((s) => s.restore);
  const [dismissed, setDismissed] = useState(() => safeStorage.getItem(DONE_KEY) === '1');
  const [name, setName] = useState('');
  const [look, setLook] = useState<{ color: string; avatar?: string }>(() => ({ color: PLAYER_COLORS[Math.floor(Math.random() * PLAYER_COLORS.length)] }));
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);

  // Gäste-Bildschirm und bereits eingerichtete Geräte: nichts anzeigen
  if (own || dismissed || loc.pathname.startsWith('/gast')) return null;

  const finish = () => {
    safeStorage.setItem(DONE_KEY, '1');
    setDismissed(true);
  };

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-bg/95 backdrop-blur-xl" role="dialog" aria-modal="true" aria-labelledby="welcome-title">
      <div className="min-h-full max-w-md mx-auto px-5 py-8 safe-top flex flex-col justify-center">
        <div className="text-center mb-6">
          <div className="text-6xl mb-2">🍻🥳</div>
          <h1 id="welcome-title" className="text-3xl font-black text-gradient">Willkommen bei PartyTime!</h1>
          <p className="text-muted mt-2">Wie heißt du? Dein Spielerprofil merkt sich Abende, Erfolge und Fotos – alles bleibt auf diesem Gerät.</p>
        </div>

        {!restoreOpen ? (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (!name.trim()) return setErr('Bitte gib deinen Namen ein.');
              const p = create(name, { color: look.color, avatar: look.avatar });
              setMe(p.id);
              finish();
              toast(`Hallo ${p.name}! Dein Profil ist angelegt. 🎉`);
            }}
          >
            <div>
              <Label>Dein Name</Label>
              <Input value={name} onChange={(e) => { setName(e.target.value); setErr(null); }} maxLength={24} placeholder="Wie sollen dich die anderen sehen?" autoFocus aria-label="Dein Name" />
            </div>
            <details className="rounded-2xl border border-line bg-surface px-4 py-3">
              <summary className="cursor-pointer font-semibold flex items-center gap-3">
                <Avatar name={name || '?'} color={look.color} avatar={look.avatar} size={36} /> Bild & Farbe wählen <span className="text-xs text-muted font-normal">(optional)</span>
              </summary>
              <div className="mt-3">
                <AvatarPicker name={name} color={look.color} avatar={look.avatar} onChange={(p) => setLook((l) => ({ ...l, ...p, avatar: 'avatar' in p ? p.avatar : l.avatar }))} />
              </div>
            </details>
            {err && <p className="text-rose-300 text-sm font-semibold" role="alert">{err}</p>}
            <Button type="submit" size="lg" block icon={<Sparkles size={20} />}>Profil anlegen & loslegen</Button>
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <button type="button" className="text-[#c4b5fd] font-semibold flex items-center gap-1.5" onClick={() => setRestoreOpen(true)}><KeyRound size={15} /> Ich habe schon ein Profil</button>
              <button type="button" className="text-muted" onClick={finish}>Als Gast weiter</button>
            </div>
            <p className="text-xs text-muted">Weitere Mitspieler legst du beim Starten einer Runde an – oder sie treten mit ihrem eigenen Handy bei.</p>
          </form>
        ) : (
          <form
            className="grid gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              const p = restore(code);
              if (!p) return setErr('Der Code ist ungültig.');
              setMe(p.id);
              finish();
              toast(`Willkommen zurück, ${p.name}!`);
            }}
          >
            <p className="text-sm text-muted">Gib den Wiederherstellungscode aus deinem Profil auf dem alten Gerät ein (Spielerprofile → dein Profil → „Wiederherstellungscode anzeigen“).</p>
            <TextArea value={code} onChange={(e) => { setCode(e.target.value); setErr(null); }} placeholder="PT1.…" rows={3} className="font-mono text-sm" aria-label="Wiederherstellungscode" />
            {err && <p className="text-rose-300 text-sm font-semibold" role="alert">{err}</p>}
            <Button type="submit" block disabled={!code.trim()}>Profil wiederherstellen</Button>
            <button type="button" className="text-sm text-muted" onClick={() => { setRestoreOpen(false); setErr(null); }}>Zurück</button>
          </form>
        )}
      </div>
    </div>
  );
}
