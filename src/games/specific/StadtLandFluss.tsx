import { useState } from 'react';
import { Play, Plus, Shuffle, X } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { useCustom } from '@/store/custom';
import { LETTERS, pick } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Stepper } from '@/components/ui/Field';
import { AnswerModePicker, defaultAnswerMode } from '@/components/game/AnswerMode';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { Countdown } from '@/components/game/Countdown';
import { idleTimer, startTimer, type TimerState } from '@/components/game/timer';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { SLF_DEFAULT, SLF_EXTREME } from '../content/misc';
import { Chips } from '../engines/common';
import { cn } from '@/lib/cn';

type Answers = Record<string, string[]>; // playerId -> Antworten je Kategorie
type Valid = Record<string, boolean[]>;

interface S {
  started: boolean;
  cats: string[];
  timerSec: number;
  /** phone = Antwortblatt am Handy (ohne Papier) · paper = Zettel & Stift · app = alte Spielstände */
  inputMode: 'phone' | 'paper' | 'app';
  usedLetters: string[];
  letter: string;
  round: number;
  phase: 'ready' | 'writing' | 'collect' | 'review' | 'done';
  timer: TimerState;
  answers: Answers;
  valid: Valid;
  roundScores: Record<string, number>;
}

export function normalizeAnswer(a: string): string {
  return a.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');
}

/** 20 Punkte: einzige gültige Antwort in der Kategorie, 10: eindeutig, 5: doppelt, 0: leer/ungültig */
export function scoreSlf(answers: Answers, valid: Valid, catCount: number): Record<string, number> {
  const ids = Object.keys(answers);
  const res: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let c = 0; c < catCount; c++) {
    const vals = ids
      .map((id) => ({ id, v: normalizeAnswer(answers[id]?.[c] ?? ''), ok: valid[id]?.[c] ?? false }))
      .filter((x) => x.v && x.ok);
    for (const x of vals) {
      const dup = vals.filter((y) => y.v === x.v).length > 1;
      res[x.id] += vals.length === 1 ? 20 : dup ? 5 : 10;
    }
  }
  return res;
}

export function StadtLandFluss({ gameId, stateKey, players }: GameProps) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const customCats = useCustom((s) => s.items.slf);
  const addCustom = useCustom((s) => s.add);
  const [newCat, setNewCat] = useState('');
  const [manualCount, setManualCount] = useState<Record<string, number>>({});

  const [s, set] = useGameState<S>(stateKey + ':slf', {
    started: false,
    cats: ['Stadt', 'Land', 'Fluss', 'Prominente', 'Ausreden', 'Dinge im Schlafzimmer'],
    timerSec: 90,
    inputMode: defaultAnswerMode('always') === 'handy' ? 'phone' : 'paper',
    usedLetters: [],
    letter: '',
    round: 0,
    phase: 'ready',
    timer: idleTimer(90),
    answers: {},
    valid: {},
    roundScores: {},
  });

  const allCats = [...new Set([...SLF_DEFAULT, ...SLF_EXTREME, ...customCats, ...s.cats])];

  const drawLetter = () => {
    const pool = LETTERS.filter((l) => !s.usedLetters.includes(l));
    const letter = pick(pool.length ? pool : LETTERS);
    playSound('success');
    const phone = s.inputMode !== 'paper';
    set({ ...s, inputMode: phone ? 'phone' : 'paper', letter, usedLetters: pool.length ? [...s.usedLetters, letter] : [letter], round: s.round + 1, phase: phone ? 'collect' : 'writing', timer: phone ? idleTimer(s.timerSec) : startTimer(s.timerSec), answers: {}, valid: {}, roundScores: {} });
    setManualCount({});
  };

  const stop = () => {
    playSound('alarm');
    set({ ...s, phase: 'review', timer: { ...s.timer, endsAt: null, remaining: 0 } });
  };

  if (!s.started) {
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          <div className="text-sm font-semibold mb-2">Kategorien ({s.cats.length} gewählt)</div>
          <Chips options={allCats} selected={s.cats} onToggle={(o) => set({ ...s, cats: s.cats.includes(o) ? s.cats.filter((x) => x !== o) : [...s.cats, o] })} />
          <div className="flex gap-2 mt-3">
            <Input placeholder="Eigene Kategorie …" value={newCat} maxLength={40} onChange={(e) => setNewCat(e.target.value)} />
            <Button variant="secondary" icon={<Plus size={18} />} disabled={!newCat.trim()} onClick={() => { addCustom('slf', newCat); set({ ...s, cats: [...new Set([...s.cats, newCat.trim()])] }); setNewCat(''); }}>Hinzufügen</Button>
          </div>
          <div className="flex items-center justify-between py-4">
            <span className="font-medium">Zeitlimit</span>
            <Stepper value={s.timerSec} min={30} max={300} step={15} suffix="s" onChange={(v) => set({ ...s, timerSec: v })} />
          </div>
          <AnswerModePicker
            value={s.inputMode === 'paper' ? 'laut' : 'handy'}
            onChange={(v) => set({ ...s, inputMode: v === 'handy' ? 'phone' : 'paper' })}
            lautLabel="📝 Auf Papier"
            handyHint={`Kein Papier nötig: Jede Person bekommt ein Antwortblatt mit Buchstabe, allen Kategorien und ${s.timerSec} Sekunden Zeit. Mit eigenen Handys spielen alle gleichzeitig. Am Ende erkennt die App doppelte Antworten und zählt die Punkte.`}
            lautHint="Jeder schreibt auf einen Zettel. Die App zeigt Buchstabe und Zeit, die Punkte tragt ihr am Ende ein."
          />
          <Button size="lg" block className="mt-4" disabled={s.cats.length < 2} icon={<Play size={20} />} onClick={() => set({ ...s, started: true })}>Spiel starten</Button>
        </Card>
      </GameShell>
    );
  }

  return (
    <GameShell def={def} stateKey={stateKey} screen={{ title: def.name, text: s.letter ? `Buchstabe: ${s.letter}` : 'Gleich geht’s los', sub: s.cats.join(' · ') }} status={<div className="text-center text-sm text-muted">Runde {Math.max(1, s.round)} · {s.cats.length} Kategorien</div>}>
      {(s.phase === 'ready' || s.phase === 'done') && (
        <div className="space-y-4 anim-pop">
          {s.phase === 'done' && Object.keys(s.roundScores).length > 0 && (
            <Card>
              <h3 className="font-black text-lg mb-2">Runde {s.round} – Ergebnis</h3>
              {Object.entries(s.roundScores).sort((a, b) => b[1] - a[1]).map(([id, n]) => (
                <div key={id} className="flex justify-between py-1"><span>{players.find((p) => p.id === id)?.name}</span><b>{n} Pkt.</b></div>
              ))}
              <p className="text-xs text-muted mt-2">Gesamtpunkte: 20 = einzige Antwort, 10 = eindeutig, 5 = doppelt. Im Punktestand zählt pro 10 Spielpunkte 1 Punkt.</p>
            </Card>
          )}
          <Button size="xl" block icon={<Shuffle size={22} />} onClick={drawLetter}>Buchstaben ziehen</Button>
        </div>
      )}

      {s.phase === 'writing' && (
        <div className="space-y-5 text-center">
          <div className="text-[7rem] leading-none font-black text-gradient anim-pop">{s.letter}</div>
          <div className="flex flex-wrap justify-center gap-2">{s.cats.map((c) => <span key={c} className="px-3 py-1 rounded-full bg-surface-2 border border-line text-sm font-semibold">{c}</span>)}</div>
          <Countdown timer={s.timer} onChange={(t) => set({ ...s, timer: t })} onEnd={stop} />
          <p className="text-muted">Schreibt eure Antworten auf!</p>
          <Button variant="danger" size="lg" block onClick={stop}>STOPP – Ich bin fertig!</Button>
        </div>
      )}

      {s.phase === 'collect' && (
        <PlayerPromptsFlow
          key={`${stateKey}:slfflow:${s.round}`}
          flowKey={`${stateKey}:slfflow:${s.round}`}
          heading={`Runde ${s.round} – der Buchstabe erscheint erst, wenn du dran bist`}
          prompts={players.map((p) => ({ playerId: p.id, title: 'Dein Antwortblatt', secret: s.letter, text: `Alles mit „${s.letter}“ – du hast ${s.timerSec} Sekunden. Leere Felder sind erlaubt.`, kind: 'text' as const, fields: s.cats, seconds: s.timerSec, confirmLabel: 'Fertig – abgeben' }))}
          onComplete={(res) => {
            const answers: Answers = {};
            const valid: Valid = {};
            for (const p of players) {
              const vals = res[p.id]?.values ?? s.cats.map(() => '');
              answers[p.id] = vals;
              valid[p.id] = vals.map((v) => !!v && normalizeAnswer(v).startsWith(s.letter.toLowerCase()));
            }
            set({ ...s, phase: 'review', answers, valid });
          }}
        />
      )}

      {s.phase === 'review' && s.inputMode !== 'paper' && (
        <Card>
          <h3 className="font-black text-lg mb-1">Antworten prüfen</h3>
          <p className="text-sm text-muted mb-4">Tippe auf eine Antwort, um sie als gültig/ungültig zu markieren. Doppelte Antworten sind markiert.</p>
          <div className="space-y-4">
            {s.cats.map((c, ci) => {
              const norm = players.map((p) => normalizeAnswer(s.answers[p.id]?.[ci] ?? ''));
              return (
                <div key={c}>
                  <div className="text-xs uppercase tracking-widest text-muted font-bold mb-1">{c}</div>
                  <div className="grid gap-1">
                    {players.map((p, pi) => {
                      const v = s.answers[p.id]?.[ci] ?? '';
                      const ok = s.valid[p.id]?.[ci] ?? false;
                      const dup = !!norm[pi] && norm.filter((x) => x === norm[pi]).length > 1;
                      return (
                        <button key={p.id} disabled={!v} onClick={() => set({ ...s, valid: { ...s.valid, [p.id]: (s.valid[p.id] ?? []).map((x, j) => (j === ci ? !x : x)) } })}
                          className={cn('flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-left border', !v ? 'border-transparent opacity-40' : ok ? 'border-emerald-500/40 bg-emerald-500/10' : 'border-rose-500/40 bg-rose-500/10 line-through')}>
                          <span className="text-sm text-muted w-24 truncate">{p.name}</span>
                          <span className="flex-1 font-semibold">{v || '—'}</span>
                          {dup && <span className="text-xs rounded-full bg-amber-400/20 text-amber-200 px-2">doppelt</span>}
                          {v && (ok ? '✓' : <X size={14} />)}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          <Button block size="lg" className="mt-5" onClick={() => {
            const rs = scoreSlf(s.answers, s.valid, s.cats.length);
            Object.entries(rs).forEach(([id, n]) => addScore(id, Math.round(n / 10)));
            logHistory(gameId, `Stadt, Land, Fluss – Runde ${s.round} (${s.letter})`);
            playSound('success');
            set({ ...s, phase: 'done', roundScores: rs });
          }}>Punkte berechnen</Button>
        </Card>
      )}

      {s.phase === 'review' && s.inputMode === 'paper' && (
        <Card>
          <h3 className="font-black text-lg mb-1">Punkte eintragen</h3>
          <p className="text-sm text-muted mb-4">Vergleicht eure Zettel: 20 = einzige Antwort, 10 = eindeutig, 5 = doppelt.</p>
          {players.map((p) => (
            <div key={p.id} className="flex items-center justify-between py-1.5">
              <span className="font-semibold">{p.name}</span>
              <Stepper value={manualCount[p.id] ?? 0} min={0} max={20 * s.cats.length} step={5} onChange={(v) => setManualCount({ ...manualCount, [p.id]: v })} />
            </div>
          ))}
          <Button block size="lg" className="mt-4" onClick={() => {
            const rs = Object.fromEntries(players.map((p) => [p.id, manualCount[p.id] ?? 0]));
            Object.entries(rs).forEach(([id, n]) => addScore(id, Math.round(n / 10)));
            logHistory(gameId, `Stadt, Land, Fluss – Runde ${s.round} (${s.letter})`);
            set({ ...s, phase: 'done', roundScores: rs });
          }}>Übernehmen</Button>
        </Card>
      )}
    </GameShell>
  );
}
