import { useState } from 'react';
import { Play, Eye } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { drawIndex, pick, randInt, shuffle } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AnswerModePicker, defaultAnswerMode } from '@/components/game/AnswerMode';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPicker } from '@/components/game/Scoreboard';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import type { PromptResponse } from '@/realtime/protocol';
import { BigCard, Chips, TurnBadge } from './common';
import { cn } from '@/lib/cn';

export interface QuizItem {
  q: string;
  /** Antwortmöglichkeiten (leer bei Schätzfragen) */
  options: string[];
  answer: string;
  numeric?: number;
  unit?: string;
  info?: string;
  cat?: string;
}

export interface QuizConfig {
  items: () => QuizItem[];
  kind: 'choice' | 'estimate';
  roulette?: boolean;
  categories?: string[];
}

interface S {
  started: boolean;
  secretAnswers: boolean;
  cats: string[];
  used: number[];
  idx: number;
  phase: 'ready' | 'question' | 'collect' | 'reveal' | 'done';
  answers: Record<string, string>;
  optionOrder: string[];
  round: number;
  rouletteMult: number;
  roulettePlayer: string | null;
  lastResult: string;
  multiRounds: number;
}

export function Quiz({ gameId, stateKey, players, config }: GameProps & { config: QuizConfig }) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const scoring = useSession((s) => !!s.session?.scoringEnabled);
  const [picked, setPicked] = useState<string[]>([]);
  const [spinning, setSpinning] = useState(false);
  const all = config.items();

  const [s, set] = useGameState<S>(stateKey + ':quiz', {
    started: false,
    secretAnswers: config.kind === 'estimate' || defaultAnswerMode('multi') === 'handy',
    cats: config.categories ?? [],
    used: [],
    idx: -1,
    phase: 'ready',
    answers: {},
    optionOrder: [],
    round: 0,
    rouletteMult: 1,
    roulettePlayer: null,
    lastResult: '',
    multiRounds: 0,
  });

  const pool = all.map((x, i) => ({ x, i })).filter(({ x }) => !config.categories || !x.cat || s.cats.includes(x.cat));
  const item = s.idx >= 0 ? all[s.idx] : null;

  const nextQuestion = () => {
    if (pool.length === 0) return;
    const usedLocal = s.used.filter((u) => pool.some((p) => p.i === u)).map((u) => pool.findIndex((p) => p.i === u));
    const r = drawIndex(pool.length, usedLocal);
    const idx = pool[r.index].i;
    const q = all[idx];
    const base = { ...s, idx, used: [...s.used.filter((u) => u !== idx), idx], answers: {}, optionOrder: shuffle(q.options), round: s.round + 1, lastResult: '' };
    setPicked([]);
    if (config.roulette) {
      setSpinning(true);
      playSound('tick');
      setTimeout(() => {
        setSpinning(false);
        playSound('success');
        set({ ...base, phase: 'question', rouletteMult: 1 + randInt(3), roulettePlayer: pick(players).id });
      }, 1300);
      return;
    }
    set({ ...base, phase: 'question' });
  };

  const award = (ids: string[], pts: number, text: string) => {
    ids.forEach((id) => addScore(id, pts));
    logHistory(gameId, `${def.name}: ${item?.q.slice(0, 50)} – ${text}`);
    playSound(ids.length ? 'success' : 'fail');
    set({ ...s, phase: 'done', lastResult: text });
  };

  const closest = (answers: Record<string, string>): string[] => {
    if (!item?.numeric) return [];
    const diffs = Object.entries(answers)
      .map(([pid, v]) => [pid, Math.abs(parseFloat(v.replace(/\./g, '').replace(',', '.')) - item.numeric!)] as const)
      .filter(([, d]) => Number.isFinite(d));
    if (!diffs.length) return [];
    const min = Math.min(...diffs.map(([, d]) => d));
    return diffs.filter(([, d]) => d === min).map(([pid]) => pid);
  };

  const names = (ids: string[]) => ids.map((id) => players.find((p) => p.id === id)?.name).filter(Boolean).join(', ');

  if (!s.started) {
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          {config.categories && (
            <div className="mb-4">
              <div className="text-sm font-semibold mb-2">Kategorien</div>
              <Chips options={config.categories} selected={s.cats} onToggle={(o) => set({ ...s, cats: s.cats.includes(o) ? s.cats.filter((x) => x !== o) : [...s.cats, o] })} />
            </div>
          )}
          {!config.roulette && (
            <AnswerModePicker
              value={s.secretAnswers ? 'handy' : 'laut'}
              onChange={(v) => set({ ...s, secretAnswers: v === 'handy' })}
              handyHint="Jeder tippt seine Antwort geheim ein – die App wertet automatisch aus und verteilt die Punkte."
              lautHint={config.kind === 'estimate' ? 'Jeder sagt seine Schätzung laut – ihr wählt danach, wer am nächsten dran war.' : 'Antwortet laut oder per Handzeichen – danach auflösen und die Richtigen antippen.'}
            />
          )}
          <Button size="lg" block className="mt-4" disabled={pool.length === 0} icon={<Play size={20} />} onClick={() => { set({ ...s, started: true }); }}>Quiz starten</Button>
        </Card>
      </GameShell>
    );
  }

  const roulettePlayer = players.find((p) => p.id === s.roulettePlayer);
  const correctIds = Object.entries(s.answers).filter(([, v]) => v === item?.answer).map(([k]) => k);

  return (
    <GameShell
      def={def}
      stateKey={stateKey}
      screen={item && s.phase !== 'ready' ? { title: def.name, text: item.q, sub: s.phase === 'reveal' || s.phase === 'done' ? `Antwort: ${item.answer}` : item.options.length ? s.optionOrder.join(' · ') : 'Schätzt!' } : undefined}
      status={<div className="text-center text-sm text-muted">Frage {Math.max(1, s.round)}</div>}
    >
      {(s.phase === 'ready' || s.phase === 'done') && (
        <div className="space-y-4 anim-pop">
          {s.phase === 'done' && (
            <Card className="text-center">
              <div className="text-4xl mb-1">🧠</div>
              <p className="font-bold text-lg">{s.lastResult}</p>
            </Card>
          )}
          {spinning ? (
            <div className="flex flex-col items-center py-10">
              <div className="text-7xl" style={{ animation: 'spin-slow .4s linear infinite' }}>🎡</div>
              <p className="mt-4 text-muted font-semibold">Das Rad dreht sich …</p>
            </div>
          ) : (
            <Button size="xl" block onClick={nextQuestion}>{s.phase === 'done' ? 'Nächste Frage' : config.roulette ? 'Rad drehen' : 'Erste Frage'}</Button>
          )}
        </div>
      )}

      {item && (s.phase === 'question' || s.phase === 'reveal') && (
        <div className="space-y-4">
          {config.roulette && roulettePlayer && (
            <>
              <TurnBadge players={[roulettePlayer]} label="muss antworten" />
              <div className="text-center"><span className="inline-block rounded-full bg-amber-400 text-black font-black px-4 py-1">×{s.rouletteMult} Punkte · {item.cat ?? 'Quiz'}</span></div>
            </>
          )}
          <BigCard tag={item.cat}>{item.q}</BigCard>
          {item.options.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-2">
              {s.optionOrder.map((o, i) => (
                <div key={o} className={cn('min-h-14 rounded-2xl border px-4 flex items-center gap-3 font-semibold', s.phase === 'reveal' && o === item.answer ? 'border-emerald-400 bg-emerald-500/20' : 'border-line bg-surface-2', s.phase === 'reveal' && o !== item.answer && 'opacity-50')}>
                  <span className="w-8 h-8 rounded-lg bg-line flex items-center justify-center text-sm">{'ABCD'[i]}</span>{o}
                </div>
              ))}
            </div>
          )}
          {s.phase === 'question' && (
            s.secretAnswers && !config.roulette ? (
              <Button block size="lg" onClick={() => set({ ...s, phase: 'collect', multiRounds: s.multiRounds + 1 })}>Antworten einsammeln</Button>
            ) : (
              <Button block size="lg" icon={<Eye size={20} />} onClick={() => set({ ...s, phase: 'reveal' })}>Auflösen</Button>
            )
          )}
          {s.phase === 'reveal' && (
            <Card>
              <p className="text-center text-lg mb-1">Richtig: <b className="text-emerald-300">{item.answer}{item.unit ? ' ' + item.unit : ''}</b></p>
              {item.info && <p className="text-center text-sm text-muted mb-3">{item.info}</p>}
              {Object.keys(s.answers).length > 0 ? (
                <>
                  <div className="grid gap-1 my-3 text-sm">
                    {Object.entries(s.answers).map(([pid, v]) => (
                      <div key={pid} className="flex justify-between rounded-xl bg-surface-2 px-3 py-2">
                        <span>{names([pid])}</span><b>{v || '–'}</b>
                      </div>
                    ))}
                  </div>
                  {config.kind === 'estimate' ? (
                    <Button block size="lg" onClick={() => { const w = closest(s.answers); award(w, 1, w.length ? `Am nächsten dran: ${names(w)}` : 'Keine gültigen Schätzungen.'); }}>Punkte vergeben</Button>
                  ) : (
                    <Button block size="lg" onClick={() => award(correctIds, 1, correctIds.length ? `Richtig lagen: ${names(correctIds)}` : 'Niemand lag richtig!')}>Punkte vergeben</Button>
                  )}
                </>
              ) : config.roulette && roulettePlayer ? (
                <div className="grid grid-cols-2 gap-3 mt-3">
                  <Button variant="secondary" onClick={() => award([], 0, `${roulettePlayer.name} lag daneben.`)}>Falsch</Button>
                  <Button variant="success" onClick={() => award([roulettePlayer.id], s.rouletteMult, `${roulettePlayer.name} holt ${s.rouletteMult} Punkt(e)!`)}>Richtig</Button>
                </div>
              ) : (
                <>
                  <p className="font-semibold mb-2 mt-3">{config.kind === 'estimate' ? 'Wer war am nächsten dran?' : 'Wer lag richtig?'}</p>
                  <PlayerPicker players={players} selected={picked} onChange={setPicked} multi />
                  <Button block size="lg" className="mt-3" onClick={() => award(picked, 1, picked.length ? `${scoring ? '+1 für ' : ''}${names(picked)}` : 'Niemand lag richtig!')}>Bestätigen</Button>
                </>
              )}
            </Card>
          )}
        </div>
      )}

      {item && s.phase === 'collect' && (
        <PlayerPromptsFlow
          key={`${stateKey}:quizflow:${s.multiRounds}`}
          flowKey={`${stateKey}:quizflow:${s.multiRounds}`}
          heading={item.q}
          prompts={players.map((p) => ({
            playerId: p.id,
            title: 'Deine Antwort',
            text: item.q,
            kind: item.options.length ? 'choice' : 'text',
            options: item.options.length ? s.optionOrder.map((o) => ({ id: o, label: o })) : undefined,
            fields: item.options.length ? undefined : [`Deine Schätzung${item.unit ? ' (' + item.unit + ')' : ''}`],
            confirmLabel: 'Antwort abgeben',
          }))}
          onComplete={(res: Record<string, PromptResponse>) => {
            const answers = Object.fromEntries(Object.entries(res).map(([pid, r]) => [pid, r.choice ?? r.values?.[0] ?? '']));
            set({ ...readState(stateKey + ':quiz', s), answers, phase: 'reveal' });
          }}
        />
      )}
      {s.phase === 'question' && !s.secretAnswers && !config.roulette && (
        <p className="mt-3 text-center text-sm text-muted">Antwortet laut oder per Handzeichen – dann auflösen.</p>
      )}
    </GameShell>
  );
}

function readState<T>(key: string, fallback: T): T {
  return (useSession.getState().session?.gameStates[key] as T | undefined) ?? fallback;
}
