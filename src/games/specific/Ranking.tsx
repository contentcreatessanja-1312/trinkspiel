import { useGameState, useSession } from '@/store/session';
import { drawIndex, shuffle } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GameShell } from '@/components/game/GameShell';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { RANKING_SETS } from '../content/misc';
import { BigCard, TurnBadge } from '../engines/common';
import { cn } from '@/lib/cn';

interface S { turn: number; used: number[]; idx: number; shuffled: string[]; order: string[]; phase: 'ready' | 'sort' | 'result'; correct: number }

export function Ranking({ gameId, stateKey, players }: GameProps) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const [s, set] = useGameState<S>(stateKey + ':rank', { turn: 0, used: [], idx: -1, shuffled: [], order: [], phase: 'ready', correct: 0 });
  const active = players[s.turn % players.length];
  const set_ = s.idx >= 0 ? RANKING_SETS[s.idx] : null;
  const truth = set_ ? [...set_.items].sort((a, b) => b[1] - a[1]).map(([n]) => n) : [];

  if (!active) return null;
  return (
    <GameShell def={def} stateKey={stateKey} screen={set_ ? { title: def.name, text: set_.title, sub: s.shuffled.join(' · ') } : undefined}>
      <TurnBadge players={[active]} label="sortiert" />
      {s.phase === 'ready' && (
        <Button size="xl" block onClick={() => { const r = drawIndex(RANKING_SETS.length, s.used); const st = RANKING_SETS[r.index]; set({ ...s, used: r.used, idx: r.index, shuffled: shuffle(st.items.map(([n]) => n)), order: [], phase: 'sort' }); }}>Aufgabe ziehen</Button>
      )}
      {set_ && s.phase === 'sort' && (
        <div className="space-y-4">
          <BigCard tag="Rangfolge">{set_.title}</BigCard>
          <p className="text-center text-muted">Tippe die Begriffe in der richtigen Reihenfolge an. Die Gruppe darf beraten!</p>
          <div className="grid gap-2">
            {s.shuffled.map((n) => {
              const pos = s.order.indexOf(n);
              return (
                <button key={n} onClick={() => set({ ...s, order: pos >= 0 ? s.order.filter((x) => x !== n) : [...s.order, n] })} className={cn('min-h-14 rounded-2xl border px-4 flex items-center gap-3 font-semibold text-left', pos >= 0 ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}>
                  <span className="w-8 h-8 rounded-lg bg-line flex items-center justify-center font-black">{pos >= 0 ? pos + 1 : ''}</span>{n}
                </button>
              );
            })}
          </div>
          <Button block size="lg" disabled={s.order.length !== s.shuffled.length} onClick={() => {
            const correct = s.order.filter((n, i) => truth[i] === n).length;
            addScore(active.id, correct);
            logHistory(gameId, `Rangfolge: ${active.name} – ${correct}/${truth.length} richtig`);
            playSound(correct >= truth.length - 1 ? 'success' : 'fail');
            set({ ...s, phase: 'result', correct });
          }}>Auflösen</Button>
        </div>
      )}
      {set_ && s.phase === 'result' && (
        <Card className="anim-pop">
          <h3 className="text-xl font-black text-center mb-3">{s.correct} von {truth.length} richtig{s.correct === truth.length ? ' – perfekt! 🎯' : ''}</h3>
          <ol className="grid gap-2 mb-5">
            {truth.map((n, i) => <li key={n} className={cn('rounded-2xl px-4 py-2 flex justify-between', s.order[i] === n ? 'bg-emerald-500/20' : 'bg-rose-500/15')}><span><b>{i + 1}.</b> {n}</span><span className="text-sm text-muted">dein Tipp: {s.order[i]}</span></li>)}
          </ol>
          <Button block size="lg" onClick={() => set({ ...s, turn: s.turn + 1, phase: 'ready', order: [] })}>Nächste Person</Button>
        </Card>
      )}
    </GameShell>
  );
}
