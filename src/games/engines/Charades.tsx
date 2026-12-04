import { useMemo, useState } from 'react';
import { Check, SkipForward, Play, EyeOff } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useCustom, type CustomKey } from '@/store/custom';
import { drawIndex } from '@/lib/random';
import { playSound, vibrate } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper } from '@/components/ui/Field';
import { GameShell } from '@/components/game/GameShell';
import { Countdown, StartCountdown } from '@/components/game/Countdown';
import { startTimer, type TimerState } from '@/components/game/timer';
import { PlayerPicker } from '@/components/game/Scoreboard';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { BigCard, TurnBadge } from './common';

export interface CharadesItem {
  text: string;
  sub?: string;
  forbidden?: string[];
}

export interface CharadesConfig {
  deck: () => CharadesItem[];
  mode: 'perform' | 'forehead';
  verb: string; // z. B. "Stelle pantomimisch dar"
  timer: number;
  customKey?: CustomKey;
  tip: string;
}

interface S {
  started: boolean;
  timerSec: number;
  turnIdx: number;
  phase: 'ready' | 'play' | 'summary';
  used: number[];
  current: number;
  timer: TimerState;
  got: string[];
  skipped: string[];
  round: number;
}

export function Charades({ gameId, stateKey, players, config }: GameProps & { config: CharadesConfig }) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const scoring = useSession((s) => s.session?.scoringEnabled);
  const countdownSec = useSettings((s) => s.countdownSec);
  const custom = useCustom((s) => (config.customKey ? s.items[config.customKey] : undefined)) ?? [];
  const deck = useMemo<CharadesItem[]>(() => [...config.deck(), ...custom.map((t) => ({ text: t }))], [custom.length]); // eslint-disable-line
  const [countIn, setCountIn] = useState(false);
  const [guessers, setGuessers] = useState<string[]>([]);

  const [s, set] = useGameState<S>(stateKey + ':charades', {
    started: false,
    timerSec: config.timer,
    turnIdx: 0,
    phase: 'ready',
    used: [],
    current: -1,
    timer: { total: config.timer, endsAt: null, remaining: null },
    got: [],
    skipped: [],
    round: 1,
  });

  const performer = players[s.turnIdx % Math.max(players.length, 1)];

  const drawNext = (st: S): S => {
    const r = drawIndex(deck.length, st.used);
    return { ...st, current: r.index, used: r.used };
  };

  const begin = () => {
    const st = drawNext({ ...s, phase: 'play', got: [], skipped: [], timer: startTimer(s.timerSec) });
    set(st);
    playSound('success');
  };

  const hit = (ok: boolean) => {
    const item = deck[s.current];
    vibrate(30);
    playSound(ok ? 'success' : 'pop');
    set(drawNext({ ...s, got: ok ? [...s.got, item.text] : s.got, skipped: ok ? s.skipped : [...s.skipped, item.text] }));
  };

  const endTurn = () => {
    set({ ...s, phase: 'summary', timer: { ...s.timer, endsAt: null, remaining: 0 } });
    setGuessers([]);
  };

  const confirmTurn = () => {
    if (performer) addScore(performer.id, s.got.length);
    guessers.forEach((g) => addScore(g, 1));
    logHistory(gameId, `${def.name}: ${performer?.name} – ${s.got.length} erraten`);
    const turnIdx = s.turnIdx + 1;
    set({ ...s, phase: 'ready', turnIdx, round: turnIdx % players.length === 0 ? s.round + 1 : s.round, got: [], skipped: [] });
  };

  if (!s.started) {
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          <div className="flex items-center justify-between py-3">
            <span className="font-medium">Zeit pro Zug</span>
            <Stepper value={s.timerSec} min={15} max={180} step={15} suffix="s" onChange={(v) => set({ ...s, timerSec: v })} />
          </div>
          <p className="text-sm text-muted mb-4">💡 {config.tip}</p>
          <Button size="lg" block icon={<Play size={20} />} onClick={() => set({ ...s, started: true })}>Los geht's</Button>
        </Card>
      </GameShell>
    );
  }

  const item = s.current >= 0 ? deck[s.current] : null;

  return (
    <GameShell
      def={def}
      stateKey={stateKey}
      screen={{ title: def.name, text: s.phase === 'play' ? `${performer?.name} ist dran – ratet mit!` : `${performer?.name} ist als Nächstes dran`, sub: config.mode === 'forehead' ? 'Gebt Hinweise!' : 'Ratet laut!' }}
      status={<div className="text-center text-sm text-muted">Runde {s.round}</div>}
    >
      {countIn && <StartCountdown seconds={countdownSec} onDone={() => { setCountIn(false); begin(); }} />}

      {s.phase === 'ready' && performer && (
        <Card className="text-center py-8 anim-pop">
          <TurnBadge players={[performer]} />
          {config.mode === 'perform' ? (
            <p className="text-muted mb-6 flex items-center justify-center gap-2"><EyeOff size={18} /> Nur {performer.name} schaut aufs Display. {config.verb} – die anderen raten.</p>
          ) : (
            <p className="text-muted mb-6">📱 {performer.name} hält das Gerät an die Stirn (Display nach außen). Die anderen geben Hinweise, ohne das Wort zu sagen.</p>
          )}
          <Button size="xl" block onClick={() => (countdownSec > 0 ? setCountIn(true) : begin())}>Start ({s.timerSec}s)</Button>
        </Card>
      )}

      {s.phase === 'play' && item && (
        <div className="space-y-5">
          <div className="flex justify-center"><Countdown timer={s.timer} onChange={(t) => set({ ...s, timer: t })} onEnd={endTurn} size={110} /></div>
          <BigCard className={config.mode === 'forehead' ? 'min-h-64 text-5xl' : ''} tag={config.mode === 'perform' ? config.verb : 'Wer bin ich?'} sub={item.sub}>
            <span className={config.mode === 'forehead' ? 'text-4xl sm:text-6xl' : ''}>{item.text}</span>
          </BigCard>
          {item.forbidden && (
            <div className="rounded-2xl border border-rose-500/40 bg-rose-950/40 p-4 text-center">
              <div className="text-xs uppercase tracking-widest text-rose-300 font-bold mb-2">Verbotene Wörter</div>
              <div className="flex flex-wrap justify-center gap-2">{item.forbidden.map((f) => <span key={f} className="px-3 py-1 rounded-full bg-rose-500/20 font-semibold">{f}</span>)}</div>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" size="xl" icon={<SkipForward />} onClick={() => hit(false)}>Weiter</Button>
            <Button variant="success" size="xl" icon={<Check />} onClick={() => hit(true)}>Erraten</Button>
          </div>
          <div className="text-center text-muted text-sm">Erraten: <b className="text-ink">{s.got.length}</b> · Übersprungen: {s.skipped.length}</div>
          <div className="flex justify-center"><Button variant="ghost" size="sm" onClick={endTurn}>Zug beenden</Button></div>
        </div>
      )}

      {s.phase === 'summary' && performer && (
        <Card className="anim-pop">
          <div className="text-center mb-4">
            <div className="text-5xl mb-2">⏰</div>
            <h2 className="text-2xl font-black">Zeit um!</h2>
            <p className="text-muted">{performer.name} hat {s.got.length} Begriff{s.got.length === 1 ? '' : 'e'} durchgebracht{scoring ? ` (+${s.got.length})` : ''}.</p>
          </div>
          {s.got.length > 0 && <p className="text-sm mb-2"><b>✓ Erraten:</b> {s.got.join(', ')}</p>}
          {s.skipped.length > 0 && <p className="text-sm text-muted mb-4"><b>↷ Übersprungen:</b> {s.skipped.join(', ')}</p>}
          {scoring && (
            <>
              <p className="font-semibold mb-2">Wer hat am meisten mitgeraten? (+1 Zusatzpunkt)</p>
              <PlayerPicker players={players.filter((p) => p.id !== performer.id)} selected={guessers} onChange={setGuessers} />
            </>
          )}
          <Button block size="lg" className="mt-4" onClick={confirmTurn}>Nächste Person</Button>
        </Card>
      )}
    </GameShell>
  );
}
