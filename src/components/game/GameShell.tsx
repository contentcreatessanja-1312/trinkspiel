import { useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Music2, Pause, Play, RotateCcw, Trophy, ListOrdered, X } from 'lucide-react';
import { useSession } from '@/store/session';
import { setScreen } from '@/realtime/room';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Scoreboard } from './Scoreboard';
import type { GameDef } from '@/games/types';
import type { PublicScreen } from '@/realtime/protocol';

export function GameShell({
  def,
  stateKey,
  children,
  status,
  screen,
}: {
  def: GameDef;
  stateKey: string;
  children: ReactNode;
  status?: ReactNode;
  /** Was auf den Handys der Mitspieler angezeigt wird (Mehrgeräte-Modus) */
  screen?: PublicScreen | null;
}) {
  const nav = useNavigate();
  const session = useSession((s) => s.session);
  const setPaused = useSession((s) => s.setPaused);
  const clear = useSession((s) => s.clearGameState);
  const logHistory = useSession((s) => s.logHistory);
  const [rules, setRules] = useState(false);
  const [scores, setScores] = useState(false);
  const [restart, setRestart] = useState(false);

  const screenJson = JSON.stringify(screen ?? null);
  useEffect(() => {
    setScreen(screen === null ? { title: def.name, text: 'Schau auf das Hauptgerät.' } : screen ?? { title: def.name });
  }, [screenJson, def.name]); // eslint-disable-line

  if (!session) return null;
  const idx = session.playlist.indexOf(def.id);
  return (
    <div>
      <div className="flex items-center gap-1.5 mb-4">
        <button onClick={() => nav('/runde')} className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2" aria-label="Zur Rundenübersicht">
          <X size={22} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="text-xs text-muted truncate">
            {session.groupName}
            {idx >= 0 && session.playlist.length > 1 && ` · Spiel ${idx + 1}/${session.playlist.length}`}
          </div>
          <h1 className="text-xl font-black truncate">
            {def.emoji} {def.name}
          </h1>
        </div>
        <span className="lg:hidden"><IconBtn label="Musikwunsch" onClick={() => nav('/musik?neu=1')}><Music2 size={20} /></IconBtn></span>
        <IconBtn label="Anleitung" onClick={() => setRules(true)}><BookOpen size={20} /></IconBtn>
        {session.scoringEnabled && <IconBtn label="Punkte" onClick={() => setScores(true)}><Trophy size={20} /></IconBtn>}
        <IconBtn label={session.paused ? 'Fortsetzen' : 'Pause'} onClick={() => setPaused(!session.paused)}>
          {session.paused ? <Play size={20} /> : <Pause size={20} />}
        </IconBtn>
      </div>
      {status && <div className="mb-4">{status}</div>}

      {session.paused ? (
        <div className="rounded-3xl border border-line bg-surface p-10 text-center anim-pop">
          <div className="text-6xl mb-4">⏸️</div>
          <h2 className="text-2xl font-black mb-2">Pause</h2>
          <p className="text-muted mb-6">Kurz durchatmen, Getränke auffüllen, Wasser trinken. Das Spiel wartet.</p>
          <Button size="lg" onClick={() => setPaused(false)} icon={<Play size={20} />}>Weiterspielen</Button>
        </div>
      ) : (
        children
      )}

      <div className="flex flex-wrap gap-2 mt-8 justify-center">
        <Button variant="ghost" size="sm" icon={<ListOrdered size={16} />} onClick={() => nav('/runde')}>Spiel wechseln</Button>
        <Button variant="ghost" size="sm" icon={<RotateCcw size={16} />} onClick={() => setRestart(true)}>Spiel neu starten</Button>
      </div>

      <Modal open={rules} onClose={() => setRules(false)} title={`${def.emoji} ${def.name}`} wide>
        <RulesContent def={def} />
      </Modal>
      <Modal open={scores} onClose={() => setScores(false)} title="Punktestand">
        <Scoreboard editable />
      </Modal>
      <ConfirmDialog
        open={restart}
        onClose={() => setRestart(false)}
        title="Spiel neu starten?"
        text="Der aktuelle Fortschritt dieses Spiels wird zurückgesetzt. Punkte bleiben erhalten."
        confirmLabel="Neu starten"
        onConfirm={() => {
          clear(stateKey);
          logHistory(def.id, `${def.name} neu gestartet`);
        }}
      />
    </div>
  );
}

function IconBtn({ children, label, onClick }: { children: ReactNode; label: string; onClick: () => void }) {
  return (
    <button onClick={onClick} aria-label={label} title={label} className="w-10 h-10 rounded-xl bg-surface-2 border border-line flex items-center justify-center hover:border-neon-violet">
      {children}
    </button>
  );
}

export function RulesContent({ def }: { def: GameDef }) {
  return (
    <div className="space-y-4 text-sm leading-relaxed">
      <p className="text-base">{def.description}</p>
      <div className="flex flex-wrap gap-2 text-xs">
        <span className="rounded-full bg-surface-2 border border-line px-2.5 py-1">👥 {def.minPlayers}–{def.maxPlayers} Personen</span>
        <span className="rounded-full bg-surface-2 border border-line px-2.5 py-1">⏱️ {def.durationMin[0]}–{def.durationMin[1]} Min.</span>
        <span className="rounded-full bg-surface-2 border border-line px-2.5 py-1">🎚️ {def.difficulty}</span>
      </div>
      <Block title="So geht's" items={def.howTo} ordered />
      <Block title="Regeln" items={def.rules} />
      {def.scoring && (
        <div>
          <h4 className="font-bold mb-1">Punkte</h4>
          <p className="text-muted">{def.scoring}</p>
        </div>
      )}
      {def.settings && <Block title="Einstellungen im Spiel" items={def.settings} />}
    </div>
  );
}

function Block({ title, items, ordered }: { title: string; items: string[]; ordered?: boolean }) {
  const L = ordered ? 'ol' : 'ul';
  return (
    <div>
      <h4 className="font-bold mb-1">{title}</h4>
      <L className={ordered ? 'list-decimal pl-5 space-y-1 text-muted' : 'list-disc pl-5 space-y-1 text-muted'}>
        {items.map((x, i) => <li key={i}>{x}</li>)}
      </L>
    </div>
  );
}
