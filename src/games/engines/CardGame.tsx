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
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { AnswerModePicker, defaultAnswerMode } from '@/components/game/AnswerMode';
import type { PromptResponse } from '@/realtime/protocol';
import type { AnswerMode } from '@/store/settings';
import { normalizeAnswer } from '../specific/StadtLandFluss';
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
  /**
   * Optionaler Handy-Modus statt Zeigen/Rufen:
   * either = jeder wählt geheim eine von zwei Optionen („A oder B?“), danach Auflösung
   * word = die beiden Aktiven tippen geheim ein Wort, die App vergleicht
   * confess = jeder tippt anonym „Ich schon“ / „Ich noch nie“, gezeigt wird nur die Anzahl
   */
  phone?: 'either' | 'word' | 'confess';
}

interface S {
  started: boolean;
  filters: string[];
  hideSensitive: boolean;
  timerSec: number;
  intro: string;
  used: Record<string, number[]>;
  phase: 'ready' | 'card' | 'collect' | 'result';
  card: CardItem | null;
  deckId: string;
  turnIdx: number;
  active: string[];
  timer: TimerState;
  round: number;
  result: string;
  failed: boolean;
  answerMode?: AnswerMode;
  collectRound?: number;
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
    answerMode: config.phone ? defaultAnswerMode('multi') : 'laut',
    collectRound: 0,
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
  const phoneOn = !!config.phone && s.answerMode === 'handy';

  /** „Strand oder Berge?“ → ['Strand', 'Berge'] */
  const eitherOptions = (text: string): [string, string] => {
    const parts = text.replace(/\?\s*$/, '').split(/\s+oder\s+/i);
    return parts.length === 2 ? [parts[0].trim(), parts[1].trim()] : ['Erste Option', 'Zweite Option'];
  };

  const phonePrompts = () => {
    const card = s.card!;
    if (config.phone === 'word') {
      return activePlayers.map((p) => ({ playerId: p.id, title: 'Gedankenlesen', text: `Kategorie: ${card.text}\nTippe das erste Wort ein, das dir einfällt – die andere Person sieht es nicht.`, kind: 'text' as const, fields: ['Dein Wort'], seconds: 20, confirmLabel: 'Wort abgeben' }));
    }
    if (config.phone === 'either') {
      const [a, b] = eitherOptions(card.text);
      return players.map((p) => ({ playerId: p.id, title: 'Entweder oder', text: card.text, kind: 'choice' as const, options: [{ id: 'a', label: a }, { id: 'b', label: b }], confirmLabel: 'Entscheidung abgeben' }));
    }
    return players.map((p) => ({ playerId: p.id, title: 'Ich hab noch nie … (anonym)', text: card.text, kind: 'choice' as const, options: [{ id: 'ja', label: '🙋 Ich schon' }, { id: 'nein', label: '😇 Ich noch nie' }], confirmLabel: 'Anonym abgeben' }));
  };

  const evaluatePhone = (res: Record<string, PromptResponse>) => {
    const card = s.card!;
    let result = '';
    let failed = false;
    if (config.phone === 'word') {
      const words = activePlayers.map((p) => ({ p, w: (res[p.id]?.values?.[0] ?? '').trim() }));
      const same = words.length === 2 && !!words[0].w && normalizeAnswer(words[0].w) === normalizeAnswer(words[1].w);
      const shown = words.map((x) => `${x.p.name}: „${x.w || '—'}“`).join(' · ');
      if (same) {
        activePlayers.forEach((p) => addScore(p.id, config.points ?? 1));
        result = `🔮 Gedanken gelesen! ${shown}`;
        playSound('success');
      } else {
        result = `Leider nicht – ${shown}`;
        playSound('fail');
      }
    } else if (config.phone === 'either') {
      const [a, b] = eitherOptions(card.text);
      const na = Object.values(res).filter((r) => r.choice === 'a').length;
      const nb = Object.values(res).filter((r) => r.choice === 'b').length;
      const minority = na === nb ? null : na < nb ? a : b;
      result = `${a}: ${na} · ${b}: ${nb}${minority ? ` – die Minderheit (${minority}) erklärt sich!` : ' – Gleichstand!'}`;
      playSound('success');
    } else {
      // Anonym: es wird nur gezählt, niemand wird zugeordnet
      const n = Object.values(res).filter((r) => r.choice === 'ja').length;
      result = n === 0 ? 'Niemand?! Ihr seid ja Engel. 😇' : `${n} von ${Object.keys(res).length} ${n === 1 ? 'hat' : 'haben'} es schon getan! 😏 Wer mag, erzählt die Geschichte.`;
      failed = n > 0 && !!config.manyIsConfession;
      playSound('success');
    }
    logHistory(gameId, `${def.name}: ${card.text.slice(0, 60)} – ${result}`);
    set({ ...s, phase: 'result', result, failed });
  };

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
          {config.phone && (
            <AnswerModePicker
              value={s.answerMode ?? 'laut'}
              onChange={(v) => set({ ...s, answerMode: v })}
              lautLabel={config.phone === 'word' ? '🗣️ Laut sagen' : config.phone === 'either' ? '✋ Handzeichen' : '🙋 Melden'}
              handyHint={config.phone === 'word' ? 'Beide tippen ihr Wort geheim ein – die App vergleicht und vergibt die Punkte.' : config.phone === 'either' ? 'Jeder wählt geheim – die App zeigt, wie viele was gewählt haben.' : 'Jeder tippt anonym „Ich schon“ oder „Ich noch nie“ – gezeigt wird nur die Anzahl, nie Namen.'}
              lautHint={config.phone === 'word' ? 'Auf 3 sagen beide gleichzeitig ein Wort.' : config.phone === 'either' ? 'Auf 3 zeigen alle gleichzeitig: linke Hand = erste, rechte Hand = zweite Option.' : 'Wer es schon getan hat, meldet sich – ihr tippt die Personen an.'}
            />
          )}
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

          {phoneOn && (
            <Button block size="xl" onClick={() => set({ ...s, phase: 'collect', collectRound: (s.collectRound ?? 0) + 1 })}>
              📱 {config.phone === 'word' ? 'Wörter eingeben' : 'Jetzt am Handy antworten'}
            </Button>
          )}
          {!phoneOn && config.outcome === 'success-fail' && (
            <div>
              {config.outcomeQuestion && <p className="text-center font-semibold mb-3">{config.outcomeQuestion}</p>}
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" size="lg" icon={<X size={20} />} onClick={() => finish('fail')}>{config.failLabel ?? 'Nicht geschafft'}</Button>
                <Button variant="success" size="lg" icon={<Check size={20} />} onClick={() => finish('success')}>{config.successLabel ?? 'Geschafft'}</Button>
              </div>
            </div>
          )}
          {!phoneOn && (config.outcome === 'pick-winner' || config.outcome === 'pick-many') && (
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
          {!phoneOn && config.outcome === 'none' && (
            <Button block size="lg" onClick={() => finish('none')}>Nächste Karte</Button>
          )}
          <div className="flex justify-center">
            <Button variant="ghost" size="sm" icon={<SkipForward size={16} />} onClick={() => draw(s.deckId)}>Karte überspringen</Button>
          </div>
        </div>
      )}

      {s.phase === 'collect' && s.card && (
        <PlayerPromptsFlow
          key={`${stateKey}:cardflow:${s.collectRound}`}
          flowKey={`${stateKey}:cardflow:${s.collectRound}`}
          heading={s.card.text}
          prompts={phonePrompts()}
          onComplete={evaluatePhone}
        />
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
