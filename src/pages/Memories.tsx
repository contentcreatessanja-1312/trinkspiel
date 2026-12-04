import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Camera, Sparkles, Trash2, ImageOff, Lock } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/Avatar';
import { PhotoCapture } from '@/components/memories/PhotoCapture';
import { GroupLockCard, PhotoLightbox, PhotoThumb } from '@/components/memories/Photos';
import { triggerPhotoChallenge } from '@/components/events/EventCenter';
import { usePhotos } from '@/store/photos';
import { useEvenings } from '@/store/evenings';
import { useGroups } from '@/store/groups';
import { useProfiles } from '@/store/profiles';
import { useSession } from '@/store/session';
import { formatDateLong } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PhotoMeta } from '@/types';

interface Section {
  key: string;
  title: string;
  date: number;
  eveningId?: string;
  groupId?: string;
  photos: PhotoMeta[];
}

export default function Memories() {
  const [params, setParams] = useSearchParams();
  const { metas, loaded, error, load, remove } = usePhotos();
  const evenings = useEvenings((s) => s.evenings);
  const groups = useGroups((s) => s.groups);
  const unlocked = useGroups((s) => s.unlocked);
  const profiles = useProfiles((s) => s.profiles);
  const session = useSession((s) => s.session);
  const [open, setOpen] = useState<PhotoMeta | null>(null);
  const [capture, setCapture] = useState(false);
  const [del, setDel] = useState<Section | null>(null);
  const groupFilter = params.get('gruppe') ?? 'alle';
  const personFilter = params.get('person');

  useEffect(() => {
    if (!loaded) void load();
  }, [loaded, load]);

  const locked = (gid?: string) => {
    const g = gid ? groups.find((x) => x.id === gid) : undefined;
    return !!g?.pinHash && !unlocked.includes(g.id);
  };

  const sections = useMemo(() => {
    const map = new Map<string, Section>();
    for (const m of metas) {
      if (groupFilter !== 'alle' && m.groupId !== groupFilter) continue;
      if (personFilter && !m.profileIds.includes(personFilter)) continue;
      const key = m.eveningId ?? 'ohne';
      const ev = m.eveningId ? evenings.find((e) => e.id === m.eveningId) : undefined;
      const sec = map.get(key) ?? {
        key,
        title: ev?.groupName ?? m.eveningName ?? (m.eveningId ? 'Spieleabend' : 'Einzelne Erinnerungen'),
        date: ev?.startedAt ?? (m.eveningId && session?.id === m.eveningId ? session.startedAt : m.takenAt),
        eveningId: m.eveningId,
        groupId: m.groupId,
        photos: [],
      };
      sec.photos.push(m);
      map.set(key, sec);
    }
    // Neueste Abende zuerst, Fotos innerhalb chronologisch
    return [...map.values()].sort((a, b) => b.date - a.date).map((s) => ({ ...s, photos: [...s.photos].sort((a, b) => a.takenAt - b.takenAt) }));
  }, [metas, evenings, groupFilter, personFilter, session]);

  const peopleWithPhotos = profiles.filter((p) => metas.some((m) => m.profileIds.includes(p.id)));
  const setParam = (k: string, v: string | null) => {
    const next = new URLSearchParams(params);
    if (v) next.set(k, v);
    else next.delete(k);
    setParams(next, { replace: true });
  };

  return (
    <div>
      <PageHeader title="📸 Unsere Erinnerungen" sub="Fotos und Foto-Challenges eurer Spieleabende – nur auf diesem Gerät gespeichert." />

      <div className="grid grid-cols-2 gap-3 mb-5">
        <Button size="lg" icon={<Camera size={20} />} onClick={() => setCapture(true)}>Foto aufnehmen</Button>
        <Button size="lg" variant="secondary" icon={<Sparkles size={20} />} disabled={!session} onClick={() => triggerPhotoChallenge()} title={session ? undefined : 'Nur während eines Spieleabends'}>Foto-Challenge</Button>
      </div>

      {(groups.length > 1 || peopleWithPhotos.length > 0) && (
        <div className="grid gap-2 mb-5">
          {groups.length > 1 && (
            <select value={groupFilter} onChange={(e) => setParam('gruppe', e.target.value === 'alle' ? null : e.target.value)} className="w-full h-11 rounded-2xl bg-surface-2 border border-line px-4" aria-label="Gruppe filtern">
              <option value="alle">Alle Gruppen</option>
              {groups.map((g) => <option key={g.id} value={g.id}>{g.pinHash ? '🔒 ' : ''}{g.name}</option>)}
            </select>
          )}
          {peopleWithPhotos.length > 0 && (
            <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
              <button onClick={() => setParam('person', null)} className={cn('h-9 px-3 rounded-full border text-sm font-semibold shrink-0', !personFilter ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}>Alle</button>
              {peopleWithPhotos.map((p) => (
                <button key={p.id} onClick={() => setParam('person', p.id)} className={cn('flex items-center gap-1.5 h-9 pl-1 pr-3 rounded-full border text-sm font-semibold shrink-0', personFilter === p.id ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}>
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={24} /> {p.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {error && <Card className="mb-4 text-amber-100 bg-amber-950/50">{error}</Card>}
      {loaded && sections.length === 0 && (
        <Card className="text-center py-10">
          <ImageOff className="mx-auto mb-3 text-muted" size={40} />
          <p className="font-semibold">Noch keine Erinnerungen</p>
          <p className="text-sm text-muted mt-1">Startet eine Foto-Challenge während eines Spieleabends oder nehmt einfach ein Foto auf.</p>
        </Card>
      )}

      <div className="grid gap-6">
        {sections.map((sec) => {
          const g = groups.find((x) => x.id === sec.groupId);
          if (locked(sec.groupId)) return <GroupLockCard key={sec.key} groupId={sec.groupId!} name={g?.name ?? sec.title} />;
          return (
            <section key={sec.key}>
              <div className="flex items-end justify-between gap-3 mb-2">
                <div className="min-w-0">
                  <h2 className="font-black text-lg truncate">{g?.pinHash && <Lock size={14} className="inline mr-1 text-amber-300" />}{sec.title}</h2>
                  <div className="text-sm text-muted">{formatDateLong(sec.date)} · {sec.photos.length} {sec.photos.length === 1 ? 'Foto' : 'Fotos'}</div>
                </div>
                <div className="flex gap-2 shrink-0">
                  {sec.eveningId && evenings.some((e) => e.id === sec.eveningId) && <Link to={`/abende/${sec.eveningId}`} className="text-sm text-[#c4b5fd] font-semibold">Zum Abend</Link>}
                  <button onClick={() => setDel(sec)} className="text-muted hover:text-rose-300" aria-label={`Galerie „${sec.title}“ löschen`}><Trash2 size={18} /></button>
                </div>
              </div>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {sec.photos.map((m) => <PhotoThumb key={m.id} meta={m} onOpen={() => setOpen(m)} />)}
              </div>
            </section>
          );
        })}
      </div>

      <PhotoLightbox meta={open ? metas.find((m) => m.id === open.id) ?? null : null} onClose={() => setOpen(null)} />
      <Modal open={capture} onClose={() => setCapture(false)} title="📷 Erinnerungsfoto">
        <PhotoCapture onDone={() => setCapture(false)} />
      </Modal>
      <ConfirmDialog
        open={!!del}
        onClose={() => setDel(null)}
        danger
        title="Ganze Galerie löschen?"
        text={del ? `Alle ${del.photos.length} Fotos von „${del.title}“ werden endgültig von diesem Gerät gelöscht. Der Spieleabend selbst bleibt erhalten.` : ''}
        confirmLabel="Galerie löschen"
        onConfirm={async () => { if (del) { await remove(del.photos.map((p) => p.id)); toast('Galerie gelöscht'); } }}
      />
    </div>
  );
}
