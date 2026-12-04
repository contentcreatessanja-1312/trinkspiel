import { useState } from 'react';
import { useGameState, useSession } from '@/store/session';
import { drawIndex } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { PlayerPicker } from '@/components/game/Scoreboard';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { TWENTY_Q_TERMS } from '../content/words';
import { TurnBadge } from '../engines/common';
import { RevealAgain } from '../engines/RevealAgain';

interface S { turn: number; used: number[]; idx: number; phase: 'ready' | 'show' | 'ask' | 'end'; count: number; log: Array<'ja' | 'nein' | '?'>; result: string }

export function TwentyQuestions({ gameId, stateKey, players }: GameProps) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const [s, set] = useGameState<S>(stateKey + ':20q', { turn: 0, used: [], idx: -1, phase: 'ready', count: 0, log: [], result: '' });
  const [winner, setWinner] = useState<string[]>([]);
  const knower = players[s.turn % players.length];
  const term = s.idx >= 0 ? TWENTY_Q_TERMS[s.idx] : '';

  const answer = (a: 'ja' | 'nein' | '?') => {
    playSound('pop');
    const count = s.count + 1;
    const log = [...s.log, a];
    if (count >= 20) {
      knower && addScore(knower.id, 2);
      logHistory(gameId, `20 Fragen: „${term}“ nicht erraten – +2 für ${knower?.name}`);
      playSound('fail');
      return set({ ...s, count, log, phase: 'end', result: `20 Fragen verbraucht! Es war „${term}“. +2 für ${knower?.name}.` });
    }
    set({ ...s, count, log });
  };

  if (!knower) return null;
  return (
    <GameShell def={def} stateKey={stateKey} screen={{ title: def.name, text: `Frage ${s.count} / 20`, sub: `${knower.name} kennt den Begriff. Nur Ja/Nein-Fragen!` }}>
      <TurnBadge players={[knower]} label="kennt den Begriff" />
      {s.phase === 'ready' && (
        <Card className="text-center">
          <p className="text-muted mb-5">{knower.name} bekommt geheim einen Begriff. Alle anderen haben 20 Ja/Nein-Fragen, um ihn zu erraten.</p>
          <Button size="xl" block onClick={() => { const r = drawIndex(TWENTY_Q_TERMS.length, s.used); setWinner([]); set({ ...s, used: r.used, idx: r.index, phase: 'show', count: 0, log: [] }); }}>Begriff ziehen</Button>
        </Card>
      )}
      {s.phase === 'show' && (
        <PlayerPromptsFlow
          key={`${stateKey}:20show:${s.turn}:${s.idx}`}
          flowKey={`${stateKey}:20show:${s.turn}:${s.idx}`}
          prompts={[{ playerId: knower.id, title: 'Dein geheimer Begriff', secret: term, text: 'Beantworte die Fragen der anderen nur mit Ja, Nein oder „Weiß nicht“.', kind: 'info' }]}
          onComplete={() => set({ ...s, phase: 'ask' })}
        />
      )}
      {s.phase === 'ask' && (
        <Card className="text-center">
          <div className="text-6xl font-black tabular-nums mb-1">{s.count}<span className="text-2xl text-muted"> / 20</span></div>
          <p className="text-muted mb-3">Gestellte Fragen – {knower.name} antwortet:</p>
          <div className="flex flex-wrap justify-center gap-1 mb-4 min-h-6">{s.log.map((l, i) => <span key={i} className={`text-xs rounded-full px-2 py-0.5 ${l === 'ja' ? 'bg-emerald-500/30' : l === 'nein' ? 'bg-rose-500/30' : 'bg-line'}`}>{l}</span>)}</div>
          <div className="grid grid-cols-3 gap-2 mb-5">
            <Button variant="success" onClick={() => answer('ja')}>Ja</Button>
            <Button variant="danger" onClick={() => answer('nein')}>Nein</Button>
            <Button variant="secondary" onClick={() => answer('?')}>Weiß nicht</Button>
          </div>
          <p className="font-semibold mb-2">Erraten? Wer war's?</p>
          <PlayerPicker players={players.filter((p) => p.id !== knower.id)} selected={winner} onChange={setWinner} multi={false} />
          <Button block size="lg" className="mt-3" disabled={!winner.length} onClick={() => {
            addScore(winner[0], 2);
            const n = players.find((p) => p.id === winner[0])?.name;
            logHistory(gameId, `20 Fragen: ${n} errät „${term}“`);
            playSound('success');
            set({ ...s, phase: 'end', result: `${n} hat „${term}“ nach ${s.count} Fragen erraten! +2` });
          }}>Erraten!</Button>
          <RevealAgain players={[knower]} getSecret={() => ({ title: 'Dein Begriff', secret: term })} />
        </Card>
      )}
      {s.phase === 'end' && (
        <Card className="text-center anim-pop">
          <div className="text-5xl mb-2">❓</div>
          <p className="text-lg font-semibold mb-5">{s.result}</p>
          <Button block size="lg" onClick={() => set({ ...s, turn: s.turn + 1, phase: 'ready' })}>Nächste Person</Button>
        </Card>
      )}
    </GameShell>
  );
}
