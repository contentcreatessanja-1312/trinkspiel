import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Play, Trophy, Camera, Gamepad2, Lock, Trash2, CalendarDays } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/Avatar';
import { useEvenings } from '@/store/evenings';
import { useSession } from '@/store/session';
import { usePhotos } from '@/store/photos';
import { useGroups } from '@/store/groups';
import { startHosting } from '@/realtime/room';
import { formatDate, formatClock } from '@/lib/format';

export default function Evenings() {
  const nav = useNavigate();
  const { evenings, suspended, removeSuspended } = useEvenings();
  const session = useSession((s) => s.session);
  const resume = useSession((s) => s.resumeSession);
  const { metas, loaded, load } = usePhotos();
  const groups = useGroups((s) => s.groups);
  const unlocked = useGroups((s) => s.unlocked);
  const [dropSuspended, setDropSuspended] = useState<string | null>(null);
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);

  const locked = (gid?: string) => {
    const g = gid ? groups.find((x) => x.id === gid) : undefined;
    return !!g?.pinHash && !unlocked.includes(g.id);
  };

  return (
    <div>
      <PageHeader title="🗓️ Spieleabende" sub="Eure Chronik – alle Abende mit Ergebnissen, Timeline und Fotos." />

      {session && (
        <Card className="mb-4 flex items-center gap-3 border-neon-violet/60">
          <span className="text-3xl">🎉</span>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted">Läuft gerade</div>
            <div className="font-bold truncate">{session.groupName}</div>
          </div>
          <Button size="sm" onClick={() => nav('/runde')}>Öffnen</Button>
        </Card>
      )}

      {suspended.length > 0 && (
        <>
          <SectionTitle>Unterbrochen – später weiterspielen</SectionTitle>
          <div className="grid gap-2 mb-6">
            {suspended.map((s) => (
              <Card key={s.id} className="flex items-center gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-bold truncate">{s.groupName}</div>
                  <div className="text-sm text-muted">{formatDate(s.startedAt)} · {s.players.length} Personen · {s.played?.length ?? 0} Spiele</div>
                </div>
                <Button size="sm" icon={<Play size={16} />} disabled={!!session} title={session ? 'Erst die laufende Runde beenden oder unterbrechen' : undefined} onClick={async () => {
                  if (!resume(s.id)) return toast('Bitte zuerst die laufende Runde beenden oder unterbrechen.', 'error');
                  if (s.mode === 'multi' && s.roomCode) await startHosting(s.roomCode);
                  toast('Willkommen zurück! 🎉');
                  nav('/runde');
                }}>Fortsetzen</Button>
                <button className="text-muted hover:text-rose-300" aria-label="Unterbrochenen Abend verwerfen" onClick={() => setDropSuspended(s.id)}><Trash2 size={18} /></button>
              </Card>
            ))}
          </div>
        </>
      )}

      <SectionTitle>Vergangene Abende ({evenings.length})</SectionTitle>
      {evenings.length === 0 && (
        <Card className="text-center py-10">
          <CalendarDays className="mx-auto mb-3 text-muted" size={40} />
          <p className="font-semibold">Noch keine gespeicherten Abende</p>
          <p className="text-sm text-muted mt-1">Wenn ihr eine Runde beendet, landet sie automatisch hier.</p>
          <Button className="mt-4" onClick={() => nav('/neu')}>Spieleabend starten</Button>
        </Card>
      )}
      <div className="grid gap-3">
        {evenings.map((e) => {
          const top = e.participants.filter((p) => p.place === 1 && p.score > 0);
          const photoCount = metas.filter((m) => m.eveningId === e.id).length;
          const isLocked = locked(e.groupId);
          return (
            <Link key={e.id} to={`/abende/${e.id}`} className="block rounded-3xl border border-line bg-surface p-4 hover:border-neon-violet transition">
              <div className="flex items-start gap-3">
                <div className="flex-1 min-w-0">
                  <div className="font-black truncate">{isLocked && <Lock size={14} className="inline mr-1 text-amber-300" />}{e.groupName}</div>
                  <div className="text-sm text-muted">{formatDate(e.startedAt)} · {formatClock(e.startedAt)}–{formatClock(e.endedAt)} Uhr</div>
                </div>
                {e.asGuest && <Badge>als Gast</Badge>}
              </div>
              {!isLocked && (
                <>
                  <div className="flex -space-x-2 mt-3">
                    {e.participants.slice(0, 10).map((p) => <Avatar key={p.playerId} name={p.name} color={p.color} avatar={p.avatar} size={30} className="ring-surface" />)}
                    {e.participants.length > 10 && <span className="text-sm text-muted pl-3 self-center">+{e.participants.length - 10}</span>}
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-sm text-muted">
                    <span className="flex items-center gap-1"><Gamepad2 size={15} /> {e.games.length} Spiele</span>
                    {photoCount > 0 && <span className="flex items-center gap-1"><Camera size={15} /> {photoCount} Fotos</span>}
                    {top.length > 0 && <span className="flex items-center gap-1 text-amber-200"><Trophy size={15} /> {top.map((t) => t.name).join(' & ')}</span>}
                  </div>
                </>
              )}
            </Link>
          );
        })}
      </div>
      <ConfirmDialog open={!!dropSuspended} onClose={() => setDropSuspended(null)} danger title="Unterbrochenen Abend verwerfen?" text="Der Spielstand wird gelöscht und kann nicht fortgesetzt werden. Bereits gespeicherte Fotos bleiben erhalten." confirmLabel="Verwerfen" onConfirm={() => { if (dropSuspended) removeSuspended(dropSuspended); }} />
    </div>
  );
}
