import { useMemo, useState } from 'react';
import { Play, Plus, Trash2 } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { useCustom, type CustomKey } from '@/store/custom';
import { drawIndex } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Input, Toggle, Stepper } from '@/components/ui/Field';
import { AnswerModePicker } from '@/components/game/AnswerMode';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { DrinkHint } from '@/components/game/DrinkHint';
import { Avatar } from '@/components/Avatar';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { BigCard, Chips } from './common';

export interface VoteQuestion {
  q: string;
  options?: string[];
  tag?: string;
}

export interface VoteConfig {
  questions?: () => VoteQuestion[];
  filterOptions?: string[];
  customKey?: CustomKey;
  anonymousDefault: boolean;
  /** Spieler in der Mehrheit bekommen einen Punkt (Abstimmung ist dann nicht anonym) */
  majorityScoring?: boolean;
  /** Frage + Optionen werden frei eingegeben */
  freeForm?: boolean;
  winnerText?: string;
}

interface S {
  started: boolean;
  anonymous: boolean;
  filters: string[];
  used: number[];
  q: VoteQuestion | null;
  phase: 'ready' | 'compose' | 'vote' | 'results';
  counts: Record<string, number>;
  voteRound: number;
  draftQ: string;
  draftOpts: string[];
  majority: string[];
}

export function Vote({ gameId, stateKey, players, config }: GameProps & { config: VoteConfig }) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const custom = useCustom((s) => (config.customKey ? s.items[config.customKey] : undefined)) ?? [];
  const [openCounts, setOpenCounts] = useState<Record<string, number>>({});

  const [s, set] = useGameState<S>(stateKey + ':vote', {
    started: false,
    anonymous: config.anonymousDefault,
    filters: config.filterOptions ?? [],
    used: [],
    q: null,
    phase: config.freeForm ? 'compose' : 'ready',
    counts: {},
    voteRound: 0,
    draftQ: '',
    draftOpts: ['', ''],
    majority: [],
  });

  const pool = useMemo(() => {
    const base = (config.questions?.() ?? []).filter((q) => !q.tag || !config.filterOptions || s.filters.includes(q.tag));
    return [...base, ...custom.map((t) => ({ q: t, tag: 'Eigene' }))];
  }, [s.filters, custom.length]); // eslint-disable-line

  const optionsOf = (q: VoteQuestion) => q.options ?? players.map((p) => p.name);
  const optionIds = (q: VoteQuestion) => (q.options ? q.options : players.map((p) => p.id));

  const draw = () => {
    if (!pool.length) return;
    const r = drawIndex(pool.length, s.used);
    setOpenCounts({});
    playSound('pop');
    set({ ...s, q: pool[r.index], used: r.used, phase: 'vote', counts: {}, voteRound: s.voteRound + 1, majority: [] });
  };

  const finishVotes = (counts: Record<string, number>, byPlayer?: Record<string, string>) => {
    let majority: string[] = [];
    if (config.majorityScoring && byPlayer && s.q) {
      const max = Math.max(0, ...Object.values(counts));
      const top = Object.keys(counts).filter((k) => counts[k] === max && max > 0);
      if (top.length === 1) {
        majority = Object.entries(byPlayer).filter(([, c]) => c === top[0]).map(([pid]) => pid);
        majority.forEach((pid) => addScore(pid, 1));
      }
    }
    const q = s.q!;
    const labels = optionsOf(q);
    const ids = optionIds(q);
    const max = Math.max(0, ...Object.values(counts));
    const winners = ids.filter((id) => (counts[id] ?? 0) === max && max > 0).map((id) => labels[ids.indexOf(id)]);
    logHistory(gameId, `${def.name}: ${q.q} → ${winners.join(', ') || 'keine Stimmen'}`);
    playSound('success');
    set({ ...s, counts, phase: 'results', majority });
  };

  if (!s.started) {
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          {config.filterOptions && (
            <div className="mb-4">
              <div className="text-sm font-semibold mb-2">Kategorien</div>
              <Chips options={config.filterOptions} selected={s.filters} onToggle={(o) => set({ ...s, filters: s.filters.includes(o) ? s.filters.filter((x) => x !== o) : [...s.filters, o] })} />
            </div>
          )}
          {!config.majorityScoring && (
            <AnswerModePicker
              value={s.anonymous ? 'handy' : 'laut'}
              onChange={(v) => set({ ...s, anonymous: v === 'handy' })}
              lautLabel="👉 Zeigen"
              handyHint="Jeder stimmt geheim ab. Das Ergebnis erscheint erst, wenn alle abgestimmt haben – ohne Namen."
              lautHint="Auf 3 zeigen alle gleichzeitig – ihr tragt danach ein, wie viele Stimmen es gab."
            />
          )}
          {config.majorityScoring && <p className="text-sm text-muted mb-2">Abgestimmt wird geheim; wer in der Mehrheit ist, bekommt einen Punkt.</p>}
          <Button size="lg" block className="mt-4" icon={<Play size={20} />} disabled={!config.freeForm && pool.length === 0} onClick={() => set({ ...s, started: true })}>Los geht's</Button>
        </Card>
      </GameShell>
    );
  }

  const q = s.q;
  const secret = s.anonymous || config.majorityScoring;

  return (
    <GameShell
      def={def}
      stateKey={stateKey}
      screen={q && s.phase !== 'compose' ? { title: def.name, text: q.q, sub: s.phase === 'results' ? 'Ergebnis auf dem Hauptgerät' : secret ? 'Stimme geheim ab!' : 'Zeigt gleichzeitig!' } : undefined}
    >
      {s.phase === 'ready' && <Button size="xl" block onClick={draw}>Nächste Frage</Button>}

      {s.phase === 'compose' && (
        <Card className="space-y-3">
          <h3 className="font-bold text-lg">Worüber soll abgestimmt werden?</h3>
          <Input placeholder="z. B. Welche Pizza bestellen wir?" value={s.draftQ} maxLength={140} onChange={(e) => set({ ...s, draftQ: e.target.value })} />
          <Toggle
            checked={s.draftOpts.length === 0}
            onChange={(v) => set({ ...s, draftOpts: v ? [] : ['', ''] })}
            label="Über Personen abstimmen"
            hint="Statt eigener Antworten stehen alle Mitspieler zur Wahl."
          />
          {s.draftOpts.map((o, i) => (
            <div key={i} className="flex gap-2">
              <Input placeholder={`Antwort ${i + 1}`} value={o} maxLength={60} onChange={(e) => set({ ...s, draftOpts: s.draftOpts.map((x, j) => (j === i ? e.target.value : x)) })} />
              {s.draftOpts.length > 2 && (
                <button className="w-12 rounded-2xl bg-surface-2 border border-line flex items-center justify-center" onClick={() => set({ ...s, draftOpts: s.draftOpts.filter((_, j) => j !== i) })} aria-label="Antwort entfernen"><Trash2 size={18} /></button>
              )}
            </div>
          ))}
          {s.draftOpts.length > 0 && s.draftOpts.length < 6 && (
            <Button variant="secondary" size="sm" icon={<Plus size={16} />} onClick={() => set({ ...s, draftOpts: [...s.draftOpts, ''] })}>Antwort hinzufügen</Button>
          )}
          <Toggle checked={s.anonymous} onChange={(v) => set({ ...s, anonymous: v })} label="Anonym" />
          <Button
            block
            size="lg"
            disabled={!s.draftQ.trim() || (s.draftOpts.length > 0 && s.draftOpts.filter((o) => o.trim()).length < 2)}
            onClick={() => {
              const opts = s.draftOpts.map((o) => o.trim()).filter(Boolean);
              setOpenCounts({});
              set({ ...s, q: { q: s.draftQ.trim(), options: opts.length ? [...new Set(opts)] : undefined }, phase: 'vote', counts: {}, voteRound: s.voteRound + 1 });
            }}
          >
            Abstimmung starten
          </Button>
        </Card>
      )}

      {q && s.phase === 'vote' && (
        <div className="space-y-4">
          <BigCard tag={q.tag}>{q.q}</BigCard>
          {secret ? (
            <PlayerPromptsFlow
              key={`${stateKey}:voteflow:${s.voteRound}`}
              flowKey={`${stateKey}:voteflow:${s.voteRound}`}
              heading={q.q}
              prompts={players.map((p) => ({
                playerId: p.id,
                title: 'Geheime Abstimmung',
                text: q.q,
                kind: 'choice',
                options: optionIds(q).map((id, i) => ({ id, label: optionsOf(q)[i] })),
                confirmLabel: 'Stimme abgeben',
              }))}
              onComplete={(res) => {
                const counts: Record<string, number> = {};
                const byPlayer: Record<string, string> = {};
                for (const [pid, r] of Object.entries(res)) {
                  if (!r.choice) continue;
                  counts[r.choice] = (counts[r.choice] ?? 0) + 1;
                  byPlayer[pid] = r.choice;
                }
                // Bei anonymen Abstimmungen werden keine Zuordnungen gespeichert.
                finishVotes(counts, config.majorityScoring ? byPlayer : undefined);
              }}
            />
          ) : (
            <Card>
              <p className="text-center font-semibold mb-1">3 … 2 … 1 – alle zeigen gleichzeitig!</p>
              <p className="text-center text-sm text-muted mb-4">Tragt ein, wie viele Stimmen jede Option bekommen hat.</p>
              <div className="grid gap-2">
                {optionIds(q).map((id, i) => {
                  const pl = players.find((p) => p.id === id);
                  return (
                    <div key={id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2">
                      {pl && <Avatar name={pl.name} color={pl.color} avatar={pl.avatar} size={30} />}
                      <span className="flex-1 font-semibold">{optionsOf(q)[i]}</span>
                      <Stepper value={openCounts[id] ?? 0} min={0} max={players.length} onChange={(v) => setOpenCounts({ ...openCounts, [id]: v })} />
                    </div>
                  );
                })}
              </div>
              <Button block size="lg" className="mt-4" onClick={() => finishVotes(openCounts)}>Ergebnis anzeigen</Button>
            </Card>
          )}
        </div>
      )}

      {q && s.phase === 'results' && <Results q={q} labels={optionsOf(q)} ids={optionIds(q)} counts={s.counts} players={players} majority={s.majority} winnerText={config.winnerText} onNext={() => (config.freeForm ? set({ ...s, phase: 'compose', draftQ: '', draftOpts: ['', ''] }) : draw())} />}
    </GameShell>
  );
}

function Results({ q, labels, ids, counts, players, majority, winnerText, onNext }: { q: VoteQuestion; labels: string[]; ids: string[]; counts: Record<string, number>; players: GameProps['players']; majority: string[]; winnerText?: string; onNext: () => void }) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const max = Math.max(0, ...Object.values(counts));
  const rows = ids.map((id, i) => ({ id, label: labels[i], n: counts[id] ?? 0 })).sort((a, b) => b.n - a.n);
  const winners = rows.filter((r) => r.n === max && max > 0);
  return (
    <Card className="anim-pop">
      <p className="text-sm text-muted text-center mb-1">{q.q}</p>
      <h2 className="text-2xl font-black text-center mb-1">
        {winners.length === 0 ? 'Keine Stimmen' : winners.length === 1 ? `🏆 ${winners[0].label}` : `Gleichstand: ${winners.map((w) => w.label).join(' & ')}`}
      </h2>
      {winners.length === 1 && winnerText && <p className="text-center text-muted mb-2">{winnerText}</p>}
      <div className="grid gap-2 my-4">
        {rows.map((r) => {
          const pl = players.find((p) => p.id === r.id);
          return (
            <div key={r.id} className="relative overflow-hidden rounded-2xl bg-surface-2 border border-line">
              <div className="absolute inset-y-0 left-0 bg-gradient-to-r from-[#6d28d9] to-[#c026d3] opacity-60 transition-all" style={{ width: total ? `${(r.n / total) * 100}%` : 0 }} />
              <div className="relative flex items-center gap-3 px-3 py-2.5">
                {pl && <Avatar name={pl.name} color={pl.color} avatar={pl.avatar} size={26} />}
                <span className="flex-1 font-semibold">{r.label}</span>
                <b className="tabular-nums">{r.n}</b>
              </div>
            </div>
          );
        })}
      </div>
      {majority.length > 0 && <p className="text-center text-sm mb-2">Mehrheit: +1 für {majority.map((id) => players.find((p) => p.id === id)?.name).join(', ')}</p>}
      {winners.length === 1 && !q.options && <DrinkHint who={winners[0].label} />}
      <Button block size="lg" className="mt-4" onClick={onNext}>Weiter</Button>
    </Card>
  );
}
