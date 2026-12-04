import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut, Gamepad2, Music, Smile, Lock, Loader2, Camera, WifiOff, UserCheck } from 'lucide-react';
import { GuestPhoto } from '@/components/memories/GuestPhoto';
import { useRoom, leaveRoom, guestRespond, guestAddMusic, guestLikeMusic, guestSubmitMood, guestRememberSecret } from '@/realtime/room';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Avatar } from '@/components/Avatar';
import { PromptForm } from '@/components/game/PromptForm';
import { MusicForm } from '@/components/MusicForm';
import { MusicList } from '@/components/MusicList';
import { MoodForm } from '@/components/MoodForm';
import { toast } from '@/components/ui/Toast';
import { playSound, vibrate } from '@/lib/sound';
import { cn } from '@/lib/cn';

type Tab = 'spiel' | 'fotos' | 'musik' | 'stimmung';

export default function Guest() {
  const nav = useNavigate();
  const room = useRoom();
  const [tab, setTab] = useState<Tab>('spiel');
  const [musicOpen, setMusicOpen] = useState(false);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [online, setOnline] = useState(typeof navigator === 'undefined' || navigator.onLine !== false);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  const [busy, setBusy] = useState(false);
  const [slow, setSlow] = useState(false);
  const [moodDone, setMoodDone] = useState<string | null>(() => sessionStorage.getItem('pz-mood-done'));
  const ps = room.publicState;
  const requests = Object.entries(room.requests);

  useEffect(() => {
    if (room.role !== 'guest') nav('/beitreten', { replace: true });
  }, [room.role, nav]);
  useEffect(() => {
    const t = setTimeout(() => setSlow(true), 8000);
    return () => clearTimeout(t);
  }, []);
  useEffect(() => {
    if (room.notice) toast(room.notice.text, room.notice.tone);
  }, [room.notice]);
  useEffect(() => {
    if (requests.length) { vibrate(120); playSound('pop'); }
  }, [requests.length]);

  if (room.status === 'kicked' || room.status === 'error') {
    return (
      <Card className="text-center py-10 mt-10">
        <div className="text-5xl mb-3">🚪</div>
        <p className="mb-5">{room.error ?? 'Verbindung getrennt.'}</p>
        <Button onClick={() => { leaveRoom(); nav('/beitreten'); }}>Zurück</Button>
      </Card>
    );
  }
  if (!ps) {
    return (
      <Card className="text-center py-10 mt-10">
        <Loader2 className="mx-auto animate-spin mb-3" size={36} />
        <p className="font-semibold">Verbinde mit Raum {room.code} …</p>
        {slow && <p className="text-sm text-muted mt-2">Dauert ungewöhnlich lange. Ist der Code richtig und das Gerät des Gastgebers online{room.kind === 'local' ? ' (Probemodus: im selben Browser geöffnet)' : ''}?</p>}
        <Button variant="ghost" className="mt-4" onClick={() => { leaveRoom(); nav('/beitreten'); }}>Abbrechen</Button>
      </Card>
    );
  }

  const me = ps.players.find((p) => p.id === room.guestId);
  const moodPending = !!ps.moodCheckId && moodDone !== ps.moodCheckId;
  const [reqId, prompt] = requests[0] ?? [];

  return (
    <div className="pb-24">
      <header className="flex items-center gap-3 mb-4">
        {me && <Avatar name={me.name} color={me.color} avatar={me.avatar} size={40} />}
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted">Raum {room.code} · {room.kind === 'local' ? 'Probemodus' : 'über Internet'}</div>
          <div className="font-black truncate">{ps.groupName}</div>
        </div>
        <button className="h-10 px-3 rounded-xl bg-surface-2 border border-line text-sm flex items-center gap-1" onClick={() => { leaveRoom(); nav('/'); }}><LogOut size={16} /> Verlassen</button>
      </header>
      {(!online || room.queued > 0) && (
        <div className="mb-3 rounded-xl bg-amber-950/60 text-amber-100 text-sm px-3 py-2 flex items-center gap-2" role="status">
          <WifiOff size={16} /> {!online ? 'Keine Verbindung – wir verbinden automatisch neu.' : `${room.queued} ${room.queued === 1 ? 'Nachricht wartet' : 'Nachrichten warten'} auf Verbindung.`}
        </div>
      )}
      {room.profileLink === 'ok' && <p className="text-xs text-emerald-300 mb-3 flex items-center gap-1"><UserCheck size={14} /> Mit deinem Profil verbunden – Ergebnisse landen in deiner Chronik.</p>}
      {ps.ended && (
        <Card className="mb-4 text-center">
          {ps.summary ? (
            <>
              <p>Die Runde wurde vom Gastgeber beendet. Danke fürs Mitspielen! 🎉</p>
              <Link to={`/abende/${ps.summary.id}`} className="inline-block mt-2 text-[#c4b5fd] font-semibold">Ergebnisse in deiner Chronik ansehen</Link>
            </>
          ) : (
            <p>Der Gastgeber hat den Abend unterbrochen. Sobald es weitergeht, kannst du mit demselben Code wieder beitreten. ⏸️</p>
          )}
        </Card>
      )}
      {ps.event && !ps.ended && (
        <Card className="mb-4 border-neon-pink/60">
          <div className="text-xs font-bold text-neon-pink mb-1">{ps.event.kind === 'foto' ? '📸 FOTO-CHALLENGE' : '✨ ÜBERRASCHUNG'}</div>
          <div className="text-xl font-black">{ps.event.title}</div>
          <p className="mt-1">{ps.event.text}</p>
          {ps.event.names.length > 0 && <p className="text-sm text-muted mt-2">Mit dabei: {ps.event.names.join(', ')}{room.guestId && ps.event.playerIds.includes(room.guestId) ? ' – also auch du! 🙌' : ''}</p>}
          {ps.event.kind === 'foto' && <Button className="mt-3" size="sm" variant="secondary" icon={<Camera size={16} />} onClick={() => { setTab('fotos'); setPhotoOpen(true); }}>Mit meinem Handy fotografieren</Button>}
          <p className="text-xs text-muted mt-2">Freiwillig – du kannst jederzeit Nein sagen.</p>
        </Card>
      )}

      {prompt && reqId && (
        <Card className="mb-4 border-neon-cyan/60 glow-cyan">
          <div className="flex items-center gap-2 text-xs text-neon-cyan font-bold mb-3"><Lock size={14} /> NUR FÜR DICH</div>
          <PromptForm key={reqId} prompt={prompt} busy={busy} onSubmit={async (r) => {
            setBusy(true);
            const ok = await guestRespond(reqId, r);
            setBusy(false);
            if (!ok) { toast('Senden fehlgeschlagen – bitte erneut versuchen.', 'error'); return false; }
            if (prompt.kind === 'info' && (prompt.secret || prompt.text)) guestRememberSecret(prompt.title, [prompt.secret, prompt.text].filter(Boolean).join('\n'));
          }} />
        </Card>
      )}

      {tab === 'spiel' && (
        <div className="grid gap-4">
          {moodPending && (
            <button onClick={() => setTab('stimmung')} className="rounded-2xl bg-gradient-to-r from-[#be185d] to-[#7c3aed] p-4 text-left font-semibold">💜 Kurzer anonymer Stimmungscheck – tippe hier</button>
          )}
          <Card className="text-center">
            <div className="text-xs uppercase tracking-widest text-muted mb-1">{ps.paused ? '⏸️ Pause' : ps.gameName ?? 'Gleich geht’s los'}</div>
            {ps.screen ? (
              <>
                <div className="text-2xl font-black my-2 whitespace-pre-line">{ps.screen.text ?? ps.screen.title}</div>
                {ps.screen.sub && <div className="text-muted whitespace-pre-line">{ps.screen.sub}</div>}
              </>
            ) : (
              <p className="text-muted">Warte auf den Gastgeber …</p>
            )}
          </Card>
          <SecretVault />
          <Card>
            <h3 className="font-bold mb-2">Mitspieler ({ps.players.length})</h3>
            <div className="grid gap-1.5">
              {[...ps.players].sort((a, b) => (ps.scores?.[b.id] ?? 0) - (ps.scores?.[a.id] ?? 0)).map((p) => (
                <div key={p.id} className="flex items-center gap-2">
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={28} />
                  <span className={cn('flex-1', p.id === room.guestId && 'font-bold')}>{p.name}{p.isHost && ' 👑'}{!p.online && <span className="text-xs text-muted"> · offline</span>}</span>
                  {ps.scores && <b className="tabular-nums">{ps.scores[p.id] ?? 0} ⭐</b>}
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === 'fotos' && (
        <div>
          {photoOpen ? (
            <Card>
              <GuestPhoto challenge={ps.event?.kind === 'foto' ? { title: ps.event.title, text: ps.event.text } : null} onDone={() => setPhotoOpen(false)} />
            </Card>
          ) : (
            <Card className="text-center py-8">
              <div className="text-5xl mb-2">📸</div>
              <p className="text-muted mb-4">Halte Momente des Abends fest. Fotos bleiben auf deinem Handy – teilen ist freiwillig.</p>
              <Button size="lg" icon={<Camera size={20} />} onClick={() => setPhotoOpen(true)}>Foto aufnehmen</Button>
              <div className="mt-4"><Link to="/erinnerungen" className="text-sm text-[#c4b5fd] font-semibold">Meine Erinnerungen ansehen</Link></div>
            </Card>
          )}
        </div>
      )}

      {tab === 'musik' && (
        <div>
          <Button size="lg" block icon={<Music size={20} />} onClick={() => setMusicOpen(true)}>Neuen Musikwunsch einreichen</Button>
          <h2 className="text-lg font-bold mt-5 mb-3">Musikwünsche ({ps.music.length})</h2>
          <MusicList wishes={ps.music} myId={room.guestId ?? ''} canManage={false} onLike={(id) => void guestLikeMusic(id)} />
          <Modal open={musicOpen} onClose={() => setMusicOpen(false)} title="🎵 Musikwunsch">
            <MusicForm list={ps.music} defaultName={me?.name ?? ''} askName={false} onSubmit={async (w) => {
              const ok = await guestAddMusic(w);
              if (!ok) return 'Senden fehlgeschlagen – bist du noch verbunden?';
              setMusicOpen(false);
              return null;
            }} />
          </Modal>
        </div>
      )}

      {tab === 'stimmung' && (
        <div>
          {moodPending ? (
            <Card>
              <p className="text-center font-semibold mb-4">Wie geht es dir gerade?</p>
              <MoodForm busy={busy} onSubmit={async (v) => {
                setBusy(true);
                const ok = await guestSubmitMood(ps.moodCheckId!, v);
                setBusy(false);
                if (!ok) return toast('Senden fehlgeschlagen.', 'error');
                sessionStorage.setItem('pz-mood-done', ps.moodCheckId!);
                setMoodDone(ps.moodCheckId);
                toast('Danke! Deine Antwort ist anonym. 💜');
                setTab('spiel');
              }} />
            </Card>
          ) : (
            <Card className="text-center py-8">
              <div className="text-5xl mb-2">💜</div>
              <p className="text-muted">Gerade läuft kein Stimmungscheck. Der Gastgeber kann einen starten – du wirst dann hier gefragt.</p>
              <p className="text-xs text-muted mt-3">Du kannst jederzeit eine Pause machen oder aussteigen – niemand muss mitspielen oder trinken.</p>
            </Card>
          )}
        </div>
      )}

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-bg/90 backdrop-blur-xl border-t border-line safe-bottom">
        <div className="grid grid-cols-4 max-w-lg mx-auto">
          {([['spiel', 'Spiel', Gamepad2], ['fotos', 'Fotos', Camera], ['musik', 'Musik', Music], ['stimmung', 'Stimmung', Smile]] as const).map(([id, label, Icon]) => (
            <button key={id} onClick={() => setTab(id)} className={cn('flex flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-medium relative', tab === id ? 'text-white' : 'text-muted')}>
              <Icon size={22} className={tab === id ? 'text-[#a78bfa]' : ''} />{label}
              {id === 'stimmung' && moodPending && <span className="absolute top-1 right-1/3 w-2 h-2 rounded-full bg-neon-pink" />}
            </button>
          ))}
        </div>
      </nav>
    </div>
  );
}

/** Geheime Infos: nur bei gedrückt gehaltenem Finger sichtbar. */
function SecretVault() {
  const secrets = useRoom((s) => s.secrets);
  const [hold, setHold] = useState<string | null>(null);
  if (!secrets.length) return null;
  return (
    <Card>
      <h3 className="font-bold mb-1 flex items-center gap-2"><Lock size={16} /> Deine geheimen Infos</h3>
      <p className="text-xs text-muted mb-3">Gedrückt halten zum Anzeigen.</p>
      <div className="grid gap-2">
        {secrets.map((s) => (
          <button
            key={s.id}
            onPointerDown={() => setHold(s.id)}
            onPointerUp={() => setHold(null)}
            onPointerLeave={() => setHold(null)}
            onContextMenu={(e) => e.preventDefault()}
            className="select-none rounded-2xl bg-surface-2 border border-line p-4 text-left min-h-16"
          >
            <div className="text-xs text-muted">{s.title}</div>
            <div className={cn('font-bold whitespace-pre-line transition', hold === s.id ? '' : 'blur-md')}>{s.text}</div>
          </button>
        ))}
      </div>
    </Card>
  );
}
