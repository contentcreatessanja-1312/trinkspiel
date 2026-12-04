import { useMemo, useState } from 'react';
import { Check, SkipForward, X, Play, Shuffle } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useProfiles } from '@/store/profiles';
import { useCustom, type CustomKey } from '@/store/custom';
import { drawIndex, pick, randInt } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Toggle } from '@/components/ui/Field';
import { Stepper } from '@/components/ui/Field';
import { GameShell } from '@/components/game/GameShell';
import { Countdown, StartCountdown } from '@/components/game/Countdown';
import { idleTimer, startTimer, type TimerState } from '@/components/game/timer';
import { PlayerPicker } from '@/components/game/Scoreboard';
import { DrinkHint } from '@/components/game/DrinkHint';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import type { Difficulty, Player } from '@/types';
import { BigCard, Chips, TurnBadge, fill, playersByIds } from './common';

export interface CardItem {
  text: string;
  sub?: string;
  tag?: string;
  level?: 1 | 2 | 3;
  sensitive?: boolean;
}

export interface DeckCtx {
  difficulty: Difficulty;
  custom: string[];
  intro: string;
  players: Player[];
}

export interface CardGameConfig {
  deck: (ctx: DeckCtx) => CardItem[];
  /** Filterbare Tags (z. B. Themen) */
  filterLabel?: string;
  filterOptions?: string[];
  turn: 'player' | 'group' | 'duel';
  randomPlayer?: boolean;
  timer?: number;
  outcome: 'none' | 'success-fail' | 'pick-winner' | 'pick-many';
  outcomeQuestion?: string;
  successLabel?: string;
  failLabel?: string;
  /** Punkte: success → aktive Spieler, winner → Gewinner, many → Ausgewählte */
  points?: number;
  /** Bei "Erfolg" bekommen die Ausgewählten (pick-many) einen Trink-/Wasserhinweis statt Punkte */
  manyIsConfession?: boolean;
  drinkOnFail?: boolean;
  instruction: string;
  /** Wahrheit/Pflicht: Spieler wählt einen Stapel */
  choiceDecks?: Array<{ id: string; label: string; emoji: string; deck: (ctx: DeckCtx) => CardItem[] }>;
  autoChoice?: boolean;
  levels?: boolean;
  sensitiveToggle?: boolean;
  customKey?: CustomKey;
  sequential?: boolean;
  /** Startinfo, die einmal pro Spiel gezogen wird (z. B. Thema oder Startsatz) */
  intro?: { label: string; options: string[] };
  cardTag?: string;
}

interface S {
  started: boolean;
  filters: string[];
  hideSensitive: boolean;
  timerSec: number;
  intro: string;
  used: Record<string, number[]>;
  phase: 'ready' | 'card' | 'result';
  card: CardItem | null;
  deckId: string;
  turnIdx: number;
  active: string[];
  timer: TimerState;
  round: number;
  result: string;
  failed: boolean;
}

const LEVEL_BY_DIFF: Record<Difficulty, number> = { leicht: 1, mittel: 2, hart: 3 };

export function CardGame({ gameId, stateKey, players, config }: GameProps & { config: CardGameConfig }) {
  const def = getGame(gameId)!;
  const session = useSession((s) => s.session)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const settings = useSettings();
  const custom = useCustom((s) => (config.customKey ? s.items[config.customKey] : undefined)) ?? [];
  const [countIn, setCountIn] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);

  const [s, set] = useGameState<S>(stateKey + ':card', () => ({
    started: false,
    filters: config.filterOptions ?? [],
    hideSensitive: settings.hideSensitive || session.players.some((p) => !!p.profileId && !!useProfiles.getState().profiles.find((x) => x.id === p.profileId)?.settings.hideSensitive),
    timerSec: config.timer ?? 0,
    intro: config.intro ? pick(config.intro.options) : '',
    used: {},
    phase: 'ready',
    card: null,
    deckId: 'main',
    turnIdx: 0,
    active: [],
    timer: idleTimer(config.timer ?? 0),
    round: 1,
    result: '',
    failed: false,
  }));

  const ctx: DeckCtx = { difficulty: session.difficulty, custom, intro: s.intro, players };

  const filterDeck = (items: CardItem[]) =>
    items.filter((c) => {
      if (config.filterOptions && c.tag && config.filterOptions.includes(c.tag) && !s.filters.includes(c.tag)) return false;
      if (s.hideSensitive && c.sensitive) return false;
      if (config.levels && c.level && c.level > LEVEL_BY_DIFF[session.difficulty]) return false;
      return true;
    });

  const decks = useMemo(() => {
    const extra: CardItem[] = custom.map((t) => ({ text: t, tag: 'Eigene' }));
    if (config.choiceDecks) {
      return Object.fromEntries(config.choiceDecks.map((d) => [d.id, filterDeck(d.deck(ctx))]));
    }
    return { main: [...filterDeck(config.deck(ctx)), ...extra] };
  }, [s.filters, s.hideSensitive, s.intro, session.difficulty, custom.length, players.length]); // eslint-disable-line

  const nextActive = (turnIdx: number): string[] => {
    if (players.length === 0) return [];
    if (config.turn === 'group') return [];
    if (config.turn === 'duel') {
      const a = players[turnIdx % players.length];
      const others = players.filter((p) => p.id !== a.id);
      return [a.id, others.length ? pick(others).id : a.id];
    }
    if (config.randomPlayer) return [players[randInt(players.length)].id];
    return [players[turnIdx % players.length].id];
  };

  const draw = (deckId: string) => {
    const deck = (decks as Record<string, CardItem[]>)[deckId] ?? [];
    if (deck.length === 0) return;
    let index: number;
    let used = s.used[deckId] ?? [];
    if (config.sequential) {
      index = used.length % deck.length;
      used = [...used, index];
    } else {
      const r = drawIndex(deck.length, used);
      index = r.index;
      used = r.used;
    }
    const raw = deck[index];
    const card = { ...raw, text: fill(raw.text, players, s.active.length ? s.active : [pick(players).id, pick(players).id]) };
    playSound('pop');
    set({ ...s, card, deckId, used: { ...s.used, [deckId]: used }, phase: 'card', timer: idleTimer(s.timerSec) });
    setPicked([]);
  };

  const start = () => {
    const active = nextActive(0);
    set({ ...s, started: true, active, phase: 'ready', turnIdx: 0 });
  };

  const finish = (outcome: 'success' | 'fail' | 'none', who: string[] = []) => {
    const pts = config.points ?? 1;
    let result = '';
    const activeP = playersByIds(players, s.active);
    let failed = false;
    if (outcome === 'success') {
      if (config.outcome === 'success-fail') {
        activeP.forEach((p) => addScore(p.id, pts));
        result = `Stark! ${session.scoringEnabled && pts ? `+${pts} für ${activeP.map((p) => p.name).join(' & ')}` : ''}`;
        playSound('success');
      } else if (config.outcome === 'pick-winner' || config.outcome === 'pick-many') {
        const w = playersByIds(players, who);
        if (config.manyIsConfession) {
          result = w.length ? `${w.map((p) => p.name).join(', ')} ${w.length === 1 ? 'hat' : 'haben'} es schon getan! 😏` : 'Niemand?! Ihr seid ja Engel. 😇';
          failed = w.length > 0;
        } else {
          w.forEach((p) => addScore(p.id, pts));
          result = w.length ? `${session.scoringEnabled ? `+${pts} für ` : '🏆 '}${w.map((p) => p.name).join(', ')}` : 'Kein Gewinner diesmal.';
        }
        playSound('success');
      }
    } else if (outcome === 'fail') {
      result = 'Diesmal nicht – kein Problem!';
      failed = !!config.drinkOnFail;
      playSound('fail');
    }
    logHistory(gameId, `${def.name}: ${s.card?.text.slice(0, 60) ?? ''}${result ? ' – ' + result : ''}`);
    if (config.outcome === 'none') return next();
    set({ ...s, phase: 'result', result, failed });
  };

  const next = () => {
    const turnIdx = s.turnIdx + 1;
    const round = config.turn === 'group' ? s.round + 1 : turnIdx % Math.max(1, players.length) === 0 ? s.round + 1 : s.round;
    set({ ...s, turnIdx, round, active: nextActive(turnIdx), phase: 'ready', card: null, result: '', failed: false, timer: idleTimer(s.timerSec) });
  };

  const activePlayers = playersByIds(players, s.active);

  // ---------- Setup ----------
  if (!s.started) {
    const empty = Object.values(decks).every((d) => (d as CardItem[]).length === 0);
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          {config.intro && (
            <div className="mb-4">
              <div className="text-sm font-semibold mb-2">{config.intro.label}</div>
              <div className="flex items-center gap-2">
                <div className="flex-1 rounded-2xl bg-surface-2 border border-line px-4 py-3 font-bold">{s.intro}</div>
                <Button variant="secondary" size="sm" icon={<Shuffle size={16} />} onClick={() => set({ ...s, intro: pick(config.intro!.options) })}>Neu</Button>
              </div>
            </div>
          )}
          {config.filterOptions && (
            <div className="mb-4">
              <div className="text-sm font-semibold mb-2">{config.filterLabel ?? 'Kategorien'}</div>
              <Chips
                options={config.filterOptions}
                selected={s.filters}
                onToggle={(o) => set({ ...s, filters: s.filters.includes(o) ? s.filters.filter((x) => x !== o) : [...s.filters, o] })}
              />
            </div>
          )}
          {config.sensitiveToggle && (
            <Toggle checked={s.hideSensitive} onChange={(v) => set({ ...s, hideSensitive: v })} label="Sensible Themen ausblenden" hint="Liebe & sehr persönliche Fragen werden nicht gezogen." />
          )}
          {config.timer !== undefined && (
            <div className="flex items-center justify-between py-3">
              <span className="font-medium">Zeit pro Zug</span>
              <Stepper value={s.timerSec} min={5} max={180} step={5} suffix="s" onChange={(v) => set({ ...s, timerSec: v, timer: idleTimer(v) })} />
            </div>
          )}
          {config.levels && <p className="text-xs text-muted mb-2">Schwierigkeit der Runde: <b>{session.difficulty}</b> (änderbar in der Rundenübersicht).</p>}
          {config.customKey && custom.length > 0 && <p className="text-xs text-muted mb-2">+ {custom.length} eigene Einträge aus den Einstellungen.</p>}
          {empty && <p className="text-rose-300 text-sm mb-2">Mit diesen Filtern gibt es keine Karten – wähle mehr Kategorien aus.</p>}
          <Button size="lg" block className="mt-3" disabled={empty} icon={<Play size={20} />} onClick={start}>Los geht's</Button>
        </Card>
      </GameShell>
    );
  }

  const screenText = s.phase === 'card' && s.card && !config.choiceDecks ? s.card.text : s.active.length ? `${activePlayers.map((p) => p.name).join(' & ')} ist dran` : 'Schaut auf das Hauptgerät';

  return (
    <GameShell
      def={def}
      stateKey={stateKey}
      screen={{ title: def.name, text: screenText, sub: `Runde ${s.round}` }}
      status={<div className="text-center text-sm text-muted">Runde {s.round} · {config.instruction}</div>}
    >
      {countIn && settings.countdownSec > 0 && (
        <StartCountdown seconds={settings.countdownSec} onDone={() => { setCountIn(false); set({ ...s, timer: startTimer(s.timerSec) }); }} />
      )}

      {s.phase === 'ready' && (
        <div className="anim-pop">
          {activePlayers.length > 0 && <TurnBadge players={activePlayers} />}
          {config.choiceDecks && !config.autoChoice ? (
            <div className="grid grid-cols-2 gap-3">
              {config.choiceDecks.map((d) => (
                <button key={d.id} onClick={() => draw(d.id)} className="h-36 rounded-3xl bg-gradient-to-br from-[#4c1d95] to-[#86198f] border border-neon-violet/40 text-2xl font-black flex flex-col items-center justify-center gap-2 glow-violet active:scale-95">
                  <span className="text-4xl">{d.emoji}</span>{d.label}
                </button>
              ))}
              <Button variant="secondary" className="col-span-2" icon={<Shuffle size={18} />} onClick={() => draw(pick(config.choiceDecks!).id)}>Zufall entscheidet</Button>
            </div>
          ) : (
            <Button size="xl" block onClick={() => draw(config.choiceDecks ? pick(config.choiceDecks).id : 'main')}>
              Karte ziehen
            </Button>
          )}
        </div>
      )}

      {s.phase === 'card' && s.card && (
        <div className="space-y-5">
          {activePlayers.length > 0 && <TurnBadge players={activePlayers} />}
          <BigCard
            tag={config.choiceDecks ? config.choiceDecks.find((d) => d.id === s.deckId)?.label : config.cardTag ?? s.card.tag}
            sub={s.card.sub ?? (config.intro ? `${config.intro.label}: ${s.intro}` : undefined)}
          >
            {s.card.text}
          </BigCard>

          {s.timerSec > 0 && config.timer !== undefined && (
            <div className="flex flex-col items-center gap-3">
              <Countdown timer={s.timer} onChange={(t) => set({ ...s, timer: t })} />
              {s.timer.endsAt === null && s.timer.remaining === null && (
                <Button variant="cyan" icon={<Play size={18} />} onClick={() => (settings.countdownSec > 0 ? setCountIn(true) : set({ ...s, timer: startTimer(s.timerSec) }))}>
                  Stoppuhr starten
                </Button>
              )}
            </div>
          )}

          {config.outcome === 'success-fail' && (
            <div>
              {config.outcomeQuestion && <p className="text-center font-semibold mb-3">{config.outcomeQuestion}</p>}
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" size="lg" icon={<X size={20} />} onClick={() => finish('fail')}>{config.failLabel ?? 'Nicht geschafft'}</Button>
                <Button variant="success" size="lg" icon={<Check size={20} />} onClick={() => finish('success')}>{config.successLabel ?? 'Geschafft'}</Button>
              </div>
            </div>
          )}
          {(config.outcome === 'pick-winner' || config.outcome === 'pick-many') && (
            <div>
              <p className="text-center font-semibold mb-3">{config.outcomeQuestion ?? (config.outcome === 'pick-winner' ? 'Wer hat gewonnen?' : 'Wer trifft zu?')}</p>
              <PlayerPicker
                players={config.turn === 'duel' ? activePlayers : players}
                selected={picked}
                multi={config.outcome === 'pick-many'}
                onChange={setPicked}
              />
              <Button block size="lg" className="mt-3" onClick={() => finish('success', picked)}>
                {picked.length ? 'Bestätigen' : config.outcome === 'pick-many' ? 'Niemand – weiter' : 'Unentschieden – weiter'}
              </Button>
            </div>
          )}
          {config.outcome === 'none' && (
            <Button block size="lg" onClick={() => finish('none')}>Nächste Karte</Button>
          )}
          <div className="flex justify-center">
            <Button variant="ghost" size="sm" icon={<SkipForward size={16} />} onClick={() => draw(s.deckId)}>Karte überspringen</Button>
          </div>
        </div>
      )}

      {s.phase === 'result' && (
        <Card className="text-center py-8 anim-pop">
          <div className="text-5xl mb-3">{s.failed ? '🙈' : '🎉'}</div>
          <p className="text-xl font-bold mb-2">{s.result}</p>
          {s.failed && <DrinkHint />}
          <Button size="lg" className="mt-6" onClick={next}>Nächste Runde</Button>
        </Card>
      )}
    </GameShell>
  );
}
