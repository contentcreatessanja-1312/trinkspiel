import { useEffect, useState } from 'react';
import { Download, Trash2, Lock, Users } from 'lucide-react';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { Avatar } from '@/components/Avatar';
import { toast } from '@/components/ui/Toast';
import { photoUrl, usePhotos } from '@/store/photos';
import { useProfiles } from '@/store/profiles';
import { useGroups } from '@/store/groups';
import { formatDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PhotoMeta } from '@/types';

export function usePhotoUrl(id: string | null, kind: 'thumb' | 'full'): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setUrl(null);
    if (id) void photoUrl(id, kind).then((u) => alive && setUrl(u));
    return () => {
      alive = false;
    };
  }, [id, kind]);
  return url;
}

export function PhotoThumb({ meta, onOpen, className }: { meta: PhotoMeta; onOpen?: () => void; className?: string }) {
  const url = usePhotoUrl(meta.id, 'thumb');
  return (
    <button onClick={onOpen} className={cn('relative aspect-square rounded-2xl overflow-hidden bg-surface-2 border border-line', className)} aria-label={`Foto vom ${formatDateTime(meta.takenAt)}${meta.challenge ? ` – ${meta.challenge.title}` : ''}`}>
      {url ? <img src={url} alt="" className="w-full h-full object-cover" loading="lazy" /> : <span className="absolute inset-0 animate-pulse bg-line/40" />}
      {meta.challenge && <span className="absolute bottom-1 left-1 right-1 text-[10px] leading-tight font-semibold bg-black/60 rounded-lg px-1.5 py-0.5 truncate text-left">📸 {meta.challenge.title}</span>}
    </button>
  );
}

/** Großansicht: Foto, Challenge, Personen (änderbar), Download und Löschen. */
export function PhotoLightbox({ meta, onClose }: { meta: PhotoMeta | null; onClose: () => void }) {
  const url = usePhotoUrl(meta?.id ?? null, 'full');
  const profiles = useProfiles((s) => s.profiles);
  const update = usePhotos((s) => s.update);
  const remove = usePhotos((s) => s.remove);
  const [confirm, setConfirm] = useState(false);
  const [editPeople, setEditPeople] = useState(false);
  useEffect(() => setEditPeople(false), [meta?.id]);
  if (!meta) return null;

  const toggleProfile = (id: string, name: string) => {
    const on = meta.profileIds.includes(id);
    void update(meta.id, {
      profileIds: on ? meta.profileIds.filter((x) => x !== id) : [...meta.profileIds, id],
      names: on ? meta.names.filter((n) => n !== name) : [...meta.names.filter((n) => n !== name), name],
    });
  };

  return (
    <Modal open onClose={onClose} title={meta.challenge?.title ?? 'Erinnerungsfoto'} wide>
      {url ? <img src={url} alt={meta.challenge?.text ?? 'Erinnerungsfoto'} className="w-full max-h-[60dvh] object-contain rounded-2xl bg-black mb-3" /> : <div className="aspect-video rounded-2xl bg-surface-2 animate-pulse mb-3" />}
      <div className="text-sm text-muted mb-1">{formatDateTime(meta.takenAt)}{meta.eveningName ? ` · ${meta.eveningName}` : ''}{meta.by ? ` · von ${meta.by}` : ''}</div>
      {meta.challenge && <p className="mb-3">{meta.challenge.text}</p>}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <Users size={16} className="text-muted" />
        {meta.names.length ? meta.names.map((n) => <span key={n} className="h-8 px-3 rounded-full bg-surface-2 border border-line text-sm font-semibold flex items-center">{n}</span>) : <span className="text-sm text-muted">Keine Personen zugeordnet</span>}
        <button className="text-sm text-[#c4b5fd] font-semibold" onClick={() => setEditPeople(!editPeople)}>{editPeople ? 'Fertig' : 'Zuordnen'}</button>
      </div>
      {editPeople && (
        <div className="flex flex-wrap gap-2 mb-4">
          {profiles.map((p) => (
            <button key={p.id} onClick={() => toggleProfile(p.id, p.name)} className={cn('flex items-center gap-1.5 h-9 pl-1 pr-3 rounded-full border text-sm font-semibold', meta.profileIds.includes(p.id) ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2 text-muted')}>
              <Avatar name={p.name} color={p.color} avatar={p.avatar} size={24} /> {p.name}
            </button>
          ))}
          {!profiles.length && <p className="text-sm text-muted">Noch keine Profile angelegt.</p>}
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" icon={<Download size={18} />} disabled={!url} onClick={() => {
          if (!url) return;
          const a = document.createElement('a');
          a.href = url;
          a.download = `PartyTime-${new Date(meta.takenAt).toISOString().slice(0, 16).replace(/[:T]/g, '-')}.jpg`;
          a.click();
        }}>Herunterladen</Button>
        <Button variant="danger" icon={<Trash2 size={18} />} onClick={() => setConfirm(true)}>Löschen</Button>
      </div>
      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} danger title="Foto löschen?" text="Das Foto wird endgültig von diesem Gerät gelöscht." confirmLabel="Endgültig löschen" onConfirm={async () => { await remove([meta.id]); toast('Foto gelöscht'); onClose(); }} />
    </Modal>
  );
}

/** Gesperrte Gruppe: PIN-Abfrage statt Inhalte. */
export function GroupLockCard({ groupId, name }: { groupId: string; name: string }) {
  const unlock = useGroups((s) => s.unlock);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState(false);
  return (
    <form className="rounded-3xl border border-line bg-surface p-4 flex flex-col sm:flex-row sm:items-center gap-3" onSubmit={async (e) => { e.preventDefault(); const ok = await unlock(groupId, pin); setErr(!ok); if (ok) setPin(''); }}>
      <div className="flex items-center gap-2 flex-1"><Lock size={18} className="text-amber-300" /><span><b>{name}</b> ist geschützt</span></div>
      <Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPin(e.target.value)} placeholder="PIN" className="sm:w-28" aria-label={`PIN für ${name}`} />
      <Button type="submit" size="sm">Entsperren</Button>
      {err && <span className="text-rose-300 text-sm" role="alert">Falsche PIN</span>}
    </form>
  );
}
