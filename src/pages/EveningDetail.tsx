import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Trash2, Star } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Toggle } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/Avatar';
import { GroupLockCard, PhotoLightbox, PhotoThumb } from '@/components/memories/Photos';
import { useEvenings } from '@/store/evenings';
import { usePhotos } from '@/store/photos';
import { useGroups } from '@/store/groups';
import { formatClock, formatDateLong, formatSpan } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PhotoMeta } from '@/types';

export default function EveningDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const evening = useEvenings((s) => s.evenings.find((e) => e.id === id));
  const removeEvening = useEvenings((s) => s.remove);
  const { metas, loaded, load, remove } = usePhotos();
  const group = useGroups((s) => s.groups.find((g) => g.id === evening?.groupId));
  const unlocked = useGroups((s) => s.unlocked);
  const [open, setOpen] = useState<PhotoMeta | null>(null);
  const [confirm, setConfirm] = useState<'abend' | 'fotos' | null>(null);
  const [withPhotos, setWithPhotos] = useState(false);
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);

  if (!evening) {
    return (
      <div>
        <PageHeader title="Spieleabend" back="/abende" />
        <Card className="text-center py-10">Dieser Abend wurde nicht gefunden.</Card>
      </div>
    );
  }
  if (group?.pinHash && !unlocked.includes(group.id)) {
    return (
      <div>
        <PageHeader title={evening.groupName} back="/abende" />
        <GroupLockCard groupId={group.id} name={group.name} />
      </div>
    );
  }

  const photos = metas.filter((m) => m.eveningId === evening.id).sort((a, b) => a.takenAt - b.takenAt);
  const byId = Object.fromEntries(evening.participants.map((p) => [p.playerId, p]));

  return (
    <div>
      <PageHeader title={evening.groupName} back="/abende" sub={`${formatDateLong(evening.startedAt)} · ${formatClock(evening.startedAt)}–${formatClock(evening.endedAt)} Uhr · ${formatSpan(evening.endedAt - evening.startedAt)}`} />
      {evening.asGuest && <p className="text-sm text-muted mb-4">Du warst als Gast mit eigenem Handy dabei – Fotos liegen beim Gastgeber, außer du hast selbst welche gemacht.</p>}

      <SectionTitle>{evening.scoringEnabled ? 'Platzierungen' : 'Mit dabei'}</SectionTitle>
      <Card className="grid gap-2 mb-6">
        {evening.participants.map((p) => (
          <div key={p.playerId} className={cn('flex items-center gap-3 rounded-2xl px-3 py-2', evening.scoringEnabled && p.place === 1 && p.score > 0 && 'bg-amber-400/10 border border-amber-400/40', p.playerId === evening.myPlayerId && 'ring-1 ring-neon-cyan')}>
            {evening.scoringEnabled && <span className={cn('w-8 h-8 rounded-full flex items-center justify-center font-black text-sm shrink-0', p.place === 1 ? 'bg-amber-400 text-black' : p.place === 2 ? 'bg-slate-300 text-black' : p.place === 3 ? 'bg-orange-400 text-black' : 'bg-line')}>{p.place}</span>}
            <Avatar name={p.name} color={p.color} avatar={p.avatar} size={32} />
            <span className="flex-1 font-semibold truncate">{p.profileId ? <Link to={`/profile/${p.profileId}`} className="hover:underline">{p.name}</Link> : p.name}</span>
            {evening.scoringEnabled && <span className="font-black flex items-center gap-1">{p.score} <Star size={15} className="text-amber-400 fill-amber-400" /></span>}
          </div>
        ))}
      </Card>

      {evening.games.length > 0 && (
        <>
          <SectionTitle>Gespielte Spiele</SectionTitle>
          <div className="grid gap-2 mb-6">
            {evening.games.map((g, i) => (
              <Card key={g.gameId + i} className="flex items-center gap-3 py-3">
                <span className="text-2xl">{g.emoji}</span>
                <span className="flex-1 font-semibold">{g.name}</span>
                {g.winners.length > 0 && <Badge color="#fbbf24">🏆 {g.winners.map((w) => byId[w]?.name ?? '?').join(' & ')}</Badge>}
              </Card>
            ))}
          </div>
        </>
      )}

      {photos.length > 0 && (
        <>
          <SectionTitle action={<Link to="/erinnerungen" className="text-sm text-[#c4b5fd] font-semibold">Alle Erinnerungen</Link>}>Erinnerungsfotos ({photos.length})</SectionTitle>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-6">
            {photos.map((m) => <PhotoThumb key={m.id} meta={m} onOpen={() => setOpen(m)} />)}
          </div>
        </>
      )}

      {evening.timeline.length > 0 && (
        <>
          <SectionTitle>Ablauf des Abends</SectionTitle>
          <Card className="mb-6">
            <ol className="relative border-l border-line ml-2">
              {evening.timeline.map((t) => {
                const ph = t.photoId ? photos.find((p) => p.id === t.photoId) : undefined;
                return (
                  <li key={t.id} className="ml-4 pb-4 last:pb-0">
                    <span className={cn('absolute -left-[5px] mt-1.5 w-2.5 h-2.5 rounded-full', t.type === 'win' ? 'bg-amber-400' : t.type === 'photo' || t.type === 'challenge' ? 'bg-neon-pink' : t.type === 'surprise' ? 'bg-neon-cyan' : 'bg-[#a78bfa]')} />
                    <div className="text-xs text-muted tabular-nums">{formatClock(t.at)} Uhr</div>
                    <div className="font-medium">{t.text}</div>
                    {ph && <PhotoThumb meta={ph} onOpen={() => setOpen(ph)} className="w-24 mt-2" />}
                  </li>
                );
              })}
            </ol>
          </Card>
        </>
      )}

      <div className="grid sm:grid-cols-2 gap-2">
        {photos.length > 0 && <Button variant="secondary" icon={<Trash2 size={18} />} onClick={() => setConfirm('fotos')}>Galerie dieses Abends löschen</Button>}
        <Button variant="danger" icon={<Trash2 size={18} />} onClick={() => setConfirm('abend')}>Abend löschen</Button>
      </div>

      <PhotoLightbox meta={open ? metas.find((m) => m.id === open.id) ?? null : null} onClose={() => setOpen(null)} />
      <ConfirmDialog open={confirm === 'fotos'} onClose={() => setConfirm(null)} danger title="Galerie löschen?" text={`Alle ${photos.length} Fotos dieses Abends werden endgültig gelöscht.`} confirmLabel="Fotos löschen" onConfirm={async () => { await remove(photos.map((p) => p.id)); toast('Galerie gelöscht'); }} />
      <ConfirmDialog
        open={confirm === 'abend'}
        onClose={() => setConfirm(null)}
        danger
        title="Spieleabend löschen?"
        text={
          <div>
            <p className="mb-3">Ergebnisse und Ablauf werden entfernt. Profile und Statistiken anderer Abende bleiben erhalten.</p>
            {photos.length > 0 && <Toggle checked={withPhotos} onChange={setWithPhotos} label={`Auch die ${photos.length} Fotos löschen`} />}
          </div>
        }
        confirmLabel="Abend löschen"
        onConfirm={async () => {
          if (withPhotos) await remove(photos.map((p) => p.id));
          removeEvening(evening.id);
          toast('Spieleabend gelöscht');
          nav('/abende');
        }}
      />
    </div>
  );
}
