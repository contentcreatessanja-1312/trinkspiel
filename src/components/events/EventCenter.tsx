import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { useLocation, useNavigate } from 'react-router-dom';
import { Camera, Shuffle, SkipForward, Check, Play, Sparkles, Eye } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/Avatar';
import { PhotoCapture } from '@/components/memories/PhotoCapture';
import { useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useCustom } from '@/store/custom';
import { useProfiles } from '@/store/profiles';
import { useMood } from '@/store/mood';
import { useEventTimer } from '@/store/eventTimer';
import { setRoomEvent, useRoom } from '@/realtime/room';
import { buildPhotoChallenge, buildSurprise, type EventContext, type Surprise } from '@/lib/events';
import { SURPRISE_TYPE_LABEL, type SurpriseType } from '@/games/content/events';
import { playSound, vibrate } from '@/lib/sound';
import type { PhotoChallenge } from '@/types';

export type ActiveEvent =
  | { kind: 'foto'; challenge: PhotoChallenge; usedId: string }
  | { kind: 'surprise'; surprise: Surprise };

interface EventUiState {
  current: ActiveEvent | null;
  show: (e: ActiveEvent) => void;
  close: () => void;
}

export const useEventUi = create<EventUiState>()((set) => ({
  current: null,
  show: (current) => set({ current }),
  close: () => set({ current: null }),
}));

function eventContext(): EventContext | null {
  const s = useSession.getState().session;
  if (!s) return null;
  const profiles = useProfiles.getState().profiles;
  const custom = useCustom.getState().items;
  return {
    players: s.players,
    used: s.usedEvents ?? [],
    played: s.played ?? [],
    photoOptOut: (p) => !!profiles.find((x) => x.id === p.profileId)?.settings.photoOptOut,
    customPhoto: custom.photo ?? [],
    customSurprise: custom.surprise ?? [],
    calmOnly: useSession.getState().drinkBlocked,
  };
}

function publish(e: ActiveEvent | null) {
  if (useRoom.getState().role !== 'host') return;
  if (!e) return setRoomEvent(null);
  if (e.kind === 'foto') setRoomEvent({ id: e.challenge.id, kind: 'foto', title: e.challenge.title, text: e.challenge.text, names: e.challenge.names, playerIds: e.challenge.playerIds });
  else setRoomEvent({ id: e.surprise.id, kind: 'surprise', title: `${SURPRISE_TYPE_LABEL[e.surprise.type]}: ${e.surprise.title}`, text: e.surprise.quiz ? e.surprise.quiz.q : e.surprise.text, names: e.surprise.names, playerIds: e.surprise.playerIds });
}

export function triggerPhotoChallenge(kind?: PhotoChallenge['kind']): boolean {
  const ctx = eventContext();
  if (!ctx) return false;
  const { challenge, usedId } = buildPhotoChallenge(ctx, kind);
  const e: ActiveEvent = { kind: 'foto', challenge, usedId };
  useEventUi.getState().show(e);
  useEventTimer.getState().mark('foto');
  publish(e);
  return true;
}

export function triggerSurprise(type?: SurpriseType): boolean {
  const ctx = eventContext();
  if (!ctx) return false;
  const e: ActiveEvent = { kind: 'surprise', surprise: buildSurprise(ctx, type) };
  useEventUi.getState().show(e);
  useEventTimer.getState().mark('surprise');
  publish(e);
  return true;
}

function finish(used: string[], timeline?: { type: 'challenge' | 'surprise'; text: string }) {
  const st = useSession.getState();
  used.forEach((u) => st.markUsed(u));
  if (timeline) st.addTimeline(timeline.type, timeline.text);
  useEventUi.getState().close();
  publish(null);
}

/** Modal für die aktuelle Foto-Aufgabe bzw. Überraschung (Gastgeber/Gemeinschaftsgerät). */
export function EventModal() {
  const current = useEventUi((s) => s.current);
  const players = useSession((s) => s.session?.players);
  const addToPlaylist = useSession((s) => s.addToPlaylist);
  const nav = useNavigate();
  const [stage, setStage] = useState<'show' | 'capture'>('show');
  const [reveal, setReveal] = useState(false);
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    setStage('show');
    setReveal(false);
    setLeft(null);
  }, [current]);
  useEffect(() => {
    if (left === null || left <= 0) return;
    const t = setTimeout(() => {
      setLeft(left - 1);
      if (left - 1 === 0) playSound('alarm');
    }, 1000);
    return () => clearTimeout(t);
  }, [left]);

  if (!current || !players) return null;
  const isPhoto = current.kind === 'foto' || current.surprise.type === 'foto';
  const title = current.kind === 'foto' ? current.challenge.title : current.surprise.title;
  const text = current.kind === 'foto' ? current.challenge.text : current.surprise.text;
  const ids = current.kind === 'foto' ? current.challenge.playerIds : current.surprise.playerIds;
  const involved = players.filter((p) => ids.includes(p.id));
  const used = current.kind === 'foto' ? [current.usedId] : [current.surprise.usedId, 'type:' + current.surprise.type];
  const label = current.kind === 'foto' ? '📸 Foto-Aufgabe' : SURPRISE_TYPE_LABEL[current.surprise.type];

  const skip = () => finish(used);
  const another = () => (current.kind === 'foto' ? (useSession.getState().markUsed(current.usedId), triggerPhotoChallenge()) : (finish(used), triggerSurprise()));

  return (
    <Modal open onClose={skip} title={label}>
      {stage === 'capture' ? (
        <PhotoCapture
          challenge={{ title, text, kind: current.kind === 'foto' ? current.challenge.kind : 'kreativ', playerIds: ids }}
          onDone={(meta) => finish(used, meta ? undefined : { type: 'challenge', text: `📸 Foto-Aufgabe „${title}“ – Foto wurde nicht gespeichert` })}
        />
      ) : (
        <div>
          <h3 className="text-2xl font-black mb-2">{title}</h3>
          <p className="text-lg leading-snug mb-4">{current.kind === 'surprise' && current.surprise.quiz ? current.surprise.quiz.q : text}</p>
          {involved.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-4">
              {involved.map((p) => (
                <span key={p.id} className="flex items-center gap-1.5 h-9 pl-1 pr-3 rounded-full bg-surface-2 border border-line text-sm font-semibold">
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={26} /> {p.name}
                </span>
              ))}
            </div>
          )}
          {involved.length === 0 && isPhoto && <p className="text-sm text-muted mb-4">👥 Die ganze Gruppe ist gefragt – wer nicht aufs Foto möchte, macht einfach das Foto.</p>}

          {current.kind === 'surprise' && current.surprise.quiz && (
            <div className="grid gap-2 mb-4">
              {current.surprise.quiz.options.map((o) => (
                <div key={o} className={`rounded-2xl border px-4 py-3 font-semibold ${reveal && o === current.surprise.quiz!.answer ? 'border-emerald-400 bg-emerald-400/15' : 'border-line bg-surface-2'}`}>{o}</div>
              ))}
              {!reveal && <Button variant="secondary" icon={<Eye size={18} />} onClick={() => setReveal(true)}>Auflösen</Button>}
            </div>
          )}

          {current.kind === 'surprise' && current.surprise.seconds && (
            <div className="text-center mb-4">
              {left === null ? (
                <Button variant="secondary" onClick={() => setLeft(current.surprise.seconds!)}>⏱️ Stoppuhr starten ({current.surprise.seconds} Sek.)</Button>
              ) : (
                <div className="text-5xl font-black tabular-nums">{left > 0 ? left : 'Zeit!'}</div>
              )}
            </div>
          )}

          <div className="grid gap-2">
            {isPhoto ? (
              <Button size="lg" block icon={<Camera size={20} />} onClick={() => setStage('capture')}>Annehmen & Kamera öffnen</Button>
            ) : current.kind === 'surprise' && current.surprise.gameId ? (
              <Button size="lg" block icon={<Play size={20} />} onClick={() => { const gid = current.surprise.gameId!; addToPlaylist(gid); finish(used, { type: 'surprise', text: `🎲 Überraschung: Spontane Runde ${title}` }); nav(`/runde/spiel/${gid}`); }}>Jetzt spielen</Button>
            ) : (
              <Button size="lg" block icon={<Check size={20} />} onClick={() => finish(used, { type: 'surprise', text: `✨ Überraschung erledigt: ${title}` })}>Erledigt!</Button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" icon={<Shuffle size={16} />} onClick={another}>Andere</Button>
              <Button variant="ghost" icon={<SkipForward size={16} />} onClick={skip}>Überspringen</Button>
            </div>
          </div>
          <p className="text-xs text-muted text-center mt-3">Alles freiwillig – überspringen ist jederzeit in Ordnung.</p>
        </div>
      )}
    </Modal>
  );
}

/** Schlägt in einstellbaren Abständen Foto-Aufgaben bzw. Überraschungen vor – dezent, nie während eines anderen Hinweises. */
export function EventPrompter() {
  const s = useSettings();
  const session = useSession((x) => x.session);
  const drinkBlocked = useSession((x) => x.drinkBlocked);
  const timer = useEventTimer();
  const current = useEventUi((x) => x.current);
  const mood = useMood();
  const loc = useLocation();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 20000);
    return () => clearInterval(iv);
  }, []);
  // Zeiten pro Abend zurücksetzen
  useEffect(() => {
    if (session && timer.sessionId !== session.id) timer.reset(session.id, Date.now());
  }, [session?.id]); // eslint-disable-line

  if (!session || session.paused || current || timer.sessionId !== session.id) return null;
  if (/^\/(stimmung|erinnerungen|gast)/.test(loc.pathname)) return null;
  if (now < timer.snoozedUntil) return null;
  const moodDue = s.moodChecks && now - mood.lastPromptAt > s.moodIntervalMin * 60000 && now > mood.snoozedUntil;
  if (moodDue) return null;

  // Bei gedrückter Stimmung keine Foto-Aufgaben, nur ruhige Überraschungen
  const photoDue = s.photoChallenges && !drinkBlocked && now - timer.lastPhotoAt > s.photoIntervalMin * 60000;
  const surpriseDue = s.surpriseMode && now - timer.lastSurpriseAt > s.surpriseIntervalMin * 60000;
  if (!photoDue && !surpriseDue) return null;
  const kind = photoDue ? 'foto' : 'surprise';

  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+128px)] lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 z-40 rounded-3xl border border-neon-pink/50 bg-surface p-4 shadow-2xl anim-pop" role="status">
      <div className="flex gap-3">
        {kind === 'foto' ? <Camera className="text-neon-pink shrink-0" /> : <Sparkles className="text-amber-300 shrink-0" />}
        <div className="flex-1">
          <p className="font-bold">{kind === 'foto' ? 'Foto-Moment! 📸' : 'Überraschung! ✨'}</p>
          <p className="text-sm text-muted">{kind === 'foto' ? 'Lust auf eine kleine Foto-Aufgabe für eure Erinnerungen?' : 'Die App hat sich etwas für euch ausgedacht.'}</p>
          <div className="flex gap-2 mt-3">
            <button className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#c026d3] font-semibold text-sm" onClick={() => { vibrate(60); if (kind === 'foto') triggerPhotoChallenge(); else triggerSurprise(); }}>Zeigen</button>
            <button className="h-10 px-4 rounded-xl bg-surface-2 border border-line font-semibold text-sm" onClick={() => timer.snooze(10)}>In 10 Min.</button>
            <button className="h-10 px-3 rounded-xl text-muted text-sm" onClick={() => timer.mark(kind)}>Überspringen</button>
          </div>
        </div>
      </div>
    </div>
  );
}
