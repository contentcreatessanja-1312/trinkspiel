import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown, ArrowUp, Pencil, Play, Plus, Shuffle, Trash2, Flag, Dices, Check, Camera, Sparkles, PauseCircle } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Segmented, Toggle } from '@/components/ui/Field';
import { ConfirmDialog } from '@/components/ui/Modal';
import { Avatar } from '@/components/Avatar';
import { Scoreboard } from '@/components/game/Scoreboard';
import { RoomPanel } from '@/components/RoomPanel';
import { useSession, MAX_PLAYERS } from '@/store/session';
import { getGame, allGames } from '@/games/lookup';
import { stopHosting } from '@/realtime/room';
import { pick } from '@/lib/random';
import { formatTime } from '@/lib/time';
import { toast } from '@/components/ui/Toast';
import { triggerPhotoChallenge, triggerSurprise } from '@/components/events/EventCenter';
import { useProfiles } from '@/store/profiles';
import { formatClock } from '@/lib/format';

export function useTimeLeft(): number | null {
  const session = useSession((s) => s.session);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(iv);
  }, []);
  if (!session || !session.timeLimitMin) return null;
  return Math.round((session.startedAt + session.timeLimitMin * 60000 - now) / 60000);
}

export default function Round() {
  const nav = useNavigate();
  const st = useSession();
  const session = st.session;
  const [newName, setNewName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [removeId, setRemoveId] = useState<string | null>(null);
  const [endOpen, setEndOpen] = useState(false);
  const [resetScores, setResetScores] = useState(false);
  const left = useTimeLeft();
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [showAllTimeline, setShowAllTimeline] = useState(false);
  const profiles = useProfiles((s) => s.profiles);
  const createProfile = useProfiles((s) => s.create);

  if (!session) {
    return (
      <div>
        <PageHeader title="Keine laufende Runde" />
        <Card className="text-center py-10">
          <div className="text-5xl mb-3">🎲</div>
          <p className="text-muted mb-5">Starte eine neue Runde, um zu spielen.</p>
          <Button size="lg" onClick={() => nav('/neu')}>Spielrunde starten</Button>
        </Card>
      </div>
    );
  }

  const current = getGame(session.playlist[session.currentIndex] ?? '');
  const play = (index: number) => {
    st.goToGame(index);
    nav(`/runde/spiel/${session.playlist[index]}`);
  };

  return (
    <div>
      <PageHeader title={session.groupName} sub={`${session.players.length} Personen · ${session.mode === 'multi' ? 'Mehrere Smartphones' : 'Gemeinschaftsgerät'} · seit ${formatTime(session.startedAt)} Uhr`} />

      {left !== null && (
        <p className={`mb-3 text-center text-sm font-semibold rounded-xl py-2 ${left <= 0 ? 'bg-amber-950/60 text-amber-100' : 'bg-surface-2 text-muted'}`}>
          {left > 0 ? `⏳ Noch ca. ${left} Min. Spielzeit` : '⏰ Die geplante Spielzeit ist erreicht – letzte Runde?'}
        </p>
      )}

      {current && (
        <Button size="xl" block icon={<Play size={22} />} onClick={() => play(session.currentIndex)}>
          Weiter: {current.emoji} {current.name}
        </Button>
      )}
      <div className="grid grid-cols-2 gap-3 mt-3">
        <Button variant="secondary" icon={<Camera size={18} />} onClick={() => triggerPhotoChallenge()}>Foto-Challenge</Button>
        <Button variant="secondary" icon={<Sparkles size={18} />} onClick={() => triggerSurprise()}>Überraschung</Button>
      </div>

      {session.mode === 'multi' && <div className="mt-4"><RoomPanel /></div>}

      <SectionTitle action={<Button variant="ghost" size="sm" icon={<Dices size={16} />} onClick={() => { const g = pick(allGames().filter((x) => x.minPlayers <= session.players.length)); const i = st.addToPlaylist(g.id); play(i); }}>Zufallsspiel</Button>}>Spielplan</SectionTitle>
      <div className="grid gap-2">
        {session.playlist.map((id, i) => {
          const g = getGame(id);
          if (!g) return null;
          const on = i === session.currentIndex;
          return (
            <div key={id} className={`flex items-center gap-3 rounded-2xl border px-3 py-2 ${on ? 'border-[#60a5fa] bg-[#1e3a8a]/30' : 'border-line bg-surface'}`}>
              <span className="text-2xl">{g.emoji}</span>
              <span className="flex-1 font-semibold">{g.name}{on && <span className="ml-2 text-xs text-[#93c5fd]">aktuell</span>}</span>
              <button className="p-2 text-muted hover:text-ink" onClick={() => play(i)} aria-label={`${g.name} spielen`}><Play size={18} /></button>
              {session.playlist.length > 1 && <button className="p-2 text-muted hover:text-rose-300" onClick={() => st.setPlaylist(session.playlist.filter((x) => x !== id))} aria-label={`${g.name} entfernen`}><Trash2 size={18} /></button>}
            </div>
          );
        })}
        <Button variant="secondary" icon={<Plus size={18} />} onClick={() => nav('/spiele')}>Spiel hinzufügen</Button>
      </div>

      <SectionTitle action={<Button variant="ghost" size="sm" icon={<Shuffle size={16} />} onClick={() => { st.shufflePlayers(); toast('Reihenfolge gemischt'); }}>Mischen</Button>}>Spieler & Reihenfolge</SectionTitle>
      <Card className="grid gap-2">
        {session.players.map((p, i) => (
          <div key={p.id} className="flex items-center gap-2">
            <span className="w-5 text-center text-muted text-sm">{i + 1}</span>
            <Avatar name={p.name} color={p.color} avatar={p.avatar} size={34} />
            {editing === p.id ? (
              <>
                <Input value={editName} autoFocus maxLength={24} onChange={(e) => setEditName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (st.renamePlayer(p.id, editName), setEditing(null))} className="h-10" />
                <button className="p-2 text-emerald-300" onClick={() => { st.renamePlayer(p.id, editName); setEditing(null); }} aria-label="Speichern"><Check size={18} /></button>
              </>
            ) : (
              <span className="flex-1 font-semibold truncate">{p.name} {p.isHost && <span className="text-xs text-muted">(Gastgeber)</span>} {p.remote && <span className="text-xs text-muted">📱</span>}</span>
            )}
            <button className="p-1.5 text-muted disabled:opacity-20" disabled={i === 0} onClick={() => st.movePlayer(p.id, -1)} aria-label="Nach oben"><ArrowUp size={16} /></button>
            <button className="p-1.5 text-muted disabled:opacity-20" disabled={i === session.players.length - 1} onClick={() => st.movePlayer(p.id, 1)} aria-label="Nach unten"><ArrowDown size={16} /></button>
            <button className="p-1.5 text-muted" onClick={() => { setEditing(p.id); setEditName(p.name); }} aria-label="Umbenennen"><Pencil size={16} /></button>
            {session.players.length > 1 && <button className="p-1.5 text-muted hover:text-rose-300" onClick={() => setRemoveId(p.id)} aria-label="Entfernen"><Trash2 size={16} /></button>}
          </div>
        ))}
        {session.players.length < MAX_PLAYERS && profiles.some((p) => p.secret && !session.players.some((x) => x.profileId === p.id)) && (
          <div className="flex gap-2 overflow-x-auto pt-2 pb-1">
            {profiles.filter((p) => p.secret && !session.players.some((x) => x.profileId === p.id)).map((p) => (
              <button key={p.id} onClick={() => {
                if (session.players.some((x) => x.name.toLowerCase() === p.name.toLowerCase())) return toast('Ein gleichnamiger Spieler ist schon dabei – bitte erst umbenennen.', 'error');
                if (st.addPlayer(p.name, { profileId: p.id, avatar: p.avatar, color: p.color })) { st.addTimeline('join', `👋 ${p.name} ist dazugekommen`); toast(`${p.name} spielt mit`); }
              }} className="flex items-center gap-1.5 h-9 pl-1 pr-3 rounded-full border border-line bg-surface-2 text-sm font-semibold shrink-0">
                <Avatar name={p.name} color={p.color} avatar={p.avatar} size={24} /> + {p.name}
              </button>
            ))}
          </div>
        )}
        {session.players.length < MAX_PLAYERS && (
          <form className="flex gap-2 mt-2" onSubmit={(e) => {
            e.preventDefault();
            if (session.players.some((p) => p.name.toLowerCase() === newName.trim().toLowerCase())) return toast('Diesen Namen gibt es schon.', 'error');
            const prof = createProfile(newName);
            if (st.addPlayer(prof.name, { profileId: prof.id, color: prof.color })) { st.addTimeline('join', `👋 ${prof.name} ist dazugekommen`); setNewName(''); toast('Spieler hinzugefügt (Profil gespeichert)'); }
          }}>
            <Input placeholder="Neuer Spieler …" value={newName} maxLength={24} onChange={(e) => setNewName(e.target.value)} />
            <Button type="submit" icon={<Plus size={18} />} disabled={!newName.trim()}>Hinzufügen</Button>
          </form>
        )}
      </Card>

      <SectionTitle action={session.scoringEnabled ? <Button variant="ghost" size="sm" onClick={() => setResetScores(true)}>Zurücksetzen</Button> : undefined}>Punktestand</SectionTitle>
      <Scoreboard editable />

      <SectionTitle>Rundeneinstellungen</SectionTitle>
      <Card className="grid gap-2">
        <Segmented value={session.difficulty} onChange={(d) => st.updateSession({ difficulty: d })} options={[{ value: 'leicht', label: 'Leicht' }, { value: 'mittel', label: 'Mittel' }, { value: 'hart', label: 'Hart' }]} />
        <Toggle checked={session.scoringEnabled} onChange={(v) => st.updateSession({ scoringEnabled: v })} label="Punktewertung" />
      </Card>

      {(session.timeline?.length ?? 0) > 0 && (
        <>
          <SectionTitle action={(session.timeline?.length ?? 0) > 8 ? <Button variant="ghost" size="sm" onClick={() => setShowAllTimeline(!showAllTimeline)}>{showAllTimeline ? 'Weniger' : 'Alle'}</Button> : undefined}>Timeline des Abends</SectionTitle>
          <Card className="grid gap-1.5 text-sm">
            {[...(session.timeline ?? [])].reverse().slice(0, showAllTimeline ? 400 : 8).map((t) => (
              <div key={t.id} className="flex gap-3"><span className="text-muted tabular-nums shrink-0">{formatClock(t.at)}</span><span>{t.text}</span></div>
            ))}
          </Card>
        </>
      )}

      {session.history.length > 0 && (
        <>
          <SectionTitle>Spielverlauf</SectionTitle>
          <Card className="grid gap-1 text-sm max-h-72 overflow-y-auto">
            {session.history.slice(0, 30).map((h) => (
              <div key={h.id} className="flex gap-3"><span className="text-muted tabular-nums">{formatTime(h.at)}</span><span>{h.text}</span></div>
            ))}
          </Card>
        </>
      )}

      <div className="mt-8 grid sm:grid-cols-2 gap-2">
        <Button variant="secondary" block icon={<PauseCircle size={18} />} onClick={() => setSuspendOpen(true)}>Abend unterbrechen</Button>
        <Button variant="danger" block icon={<Flag size={18} />} onClick={() => setEndOpen(true)}>Runde beenden</Button>
      </div>
      <ConfirmDialog open={suspendOpen} onClose={() => setSuspendOpen(false)} title="Abend unterbrechen?" text="Spielstand, Punkte und Timeline werden gespeichert. Unter „Spieleabende“ könnt ihr später genau hier weitermachen." confirmLabel="Unterbrechen" onConfirm={() => { stopHosting(false); st.suspendSession(); toast('Abend gespeichert – bis bald! 👋'); nav('/abende'); }} />

      <ConfirmDialog open={!!removeId} onClose={() => setRemoveId(null)} title="Spieler entfernen?" text="Die Punkte dieser Person gehen verloren." danger confirmLabel="Entfernen" onConfirm={() => removeId && st.removePlayer(removeId)} />
      <ConfirmDialog open={resetScores} onClose={() => setResetScores(false)} title="Punkte zurücksetzen?" danger confirmLabel="Zurücksetzen" onConfirm={st.resetScores} />
      <ConfirmDialog open={endOpen} onClose={() => setEndOpen(false)} title="Runde beenden?" text="Es folgt die Siegerehrung. Der Abend wird mit Ergebnissen, Timeline und Fotos dauerhaft gespeichert." confirmLabel="Beenden" onConfirm={() => { st.updateSession({ ended: true }); stopHosting(); st.endSession(); nav('/ende'); }} />
    </div>
  );
}
