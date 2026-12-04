import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input, Label, TextArea } from '@/components/ui/Field';
import { validateWish, type NewWish } from '@/store/music';
import type { MusicWish } from '@/types';

export function MusicForm({ list, defaultName, askName, onSubmit }: { list: MusicWish[]; defaultName: string; askName: boolean; onSubmit: (w: NewWish) => Promise<string | null> | string | null }) {
  const [title, setTitle] = useState('');
  const [artist, setArtist] = useState('');
  const [message, setMessage] = useState('');
  const [link, setLink] = useState('');
  const [name, setName] = useState(defaultName);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const w: NewWish = { title, artist, message, link, by: name || 'Gast' };
    const v = validateWish(list, w);
    if (v && !v.ok) return setError(v.error);
    setBusy(true);
    const err = await onSubmit(w);
    setBusy(false);
    if (err) setError(err);
  };

  return (
    <form onSubmit={submit} className="grid gap-3">
      <div><Label>Songtitel *</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Atemlos durch die Nacht" maxLength={120} autoFocus /></div>
      <div><Label>Interpret *</Label><Input value={artist} onChange={(e) => setArtist(e.target.value)} placeholder="z. B. Helene Fischer" maxLength={120} /></div>
      {askName && <div><Label>Dein Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Wer wünscht sich das?" maxLength={24} /></div>}
      <div><Label hint="optional">Nachricht</Label><TextArea value={message} onChange={(e) => setMessage(e.target.value)} placeholder="z. B. Für die Tanzfläche!" maxLength={140} className="min-h-16" /></div>
      <div><Label hint="optional – Spotify, YouTube, Apple Music …">Link zum Lied</Label><Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://…" inputMode="url" maxLength={300} /></div>
      {error && <p className="text-rose-300 text-sm font-semibold" role="alert">{error}</p>}
      <Button type="submit" size="lg" block disabled={busy}>Musikwunsch absenden</Button>
    </form>
  );
}
