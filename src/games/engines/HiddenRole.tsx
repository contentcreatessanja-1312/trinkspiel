import { useState } from 'react';
import { Play } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { shuffle } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper, Toggle } from '@/components/ui/Field';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { Countdown } from '@/components/game/Countdown';
import { idleTimer, startTimer, type TimerState } from '@/components/game/timer';
import { Avatar } from '@/components/Avatar';
import { hostClearSecrets } from '@/realtime/room';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import type { Player } from '@/types';
import { BigCard, Chips, Notice } from './common';
import { RevealAgain } from './RevealAgain';

export interface SecretInfo {
  title: string;
  secret?: string;
  text?: string;
}

export interface Assignment {
  secrets: Record<string, SecretInfo>;
  special: string[];
  /** Auflösungstext, z. B. „Das Wort war: Pizza“ */
  reveal: string;
  /** Öffentliche Info für alle (z. B. die Frage bei „Wer lügt?“) */
  publicText?: string;
}

export interface HiddenRoleConfig {
  categories?: string[];
  assign: (players: Player[], opts: { categories: string[]; specials: number; hint: boolean }) => Assignment;
  specialName: string;
  specialPlural: string;
  resolution: 'vote' | 'guess';
  specialCanGuess?: string;
  clueText?: string;
  discussionSec: number;
  maxSpecials?: number;
  hintOption?: string;
  guessQuestion?: string;
  minPlayers?: number;
}

interface S {
  started: boolean;
  categories: string[];
  specials: number;
  hint: boolean;
  discussionSec: number;
  round: number;
  phase: 'distribute' | 'clues' | 'discuss' | 'vote' | 'result' | 'guess' | 'end';
  a: Assignment | null;
  order: string[];
  timer: TimerState;
  votes: Record<string, number>;
  accused: string[];
  caught: boolean;
  outcome: string;
}

export function HiddenRole({ gameId, stateKey, players, config }: GameProps & { config: HiddenRoleConfig }) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const [guessOk, setGuessOk] = useState<boolean | null>(null);
  const maxSpecials = Math.min(config.maxSpecials ?? 1, Math.max(1, Math.floor((players.length - 1) / 2)));

  const [s, set] = useGameState<S>(stateKey + ':hidden', {
    started: false,
    categories: config.categories ?? [],
    specials: 1,
    hint: false,
    discussionSec: config.discussionSec,
    round: 0,
    phase: 'distribute',
    a: null,
    order: [],
    timer: idleTimer(config.discussionSec),
    votes: {},
    accused: [],
    caught: false,
    outcome: '',
  });

  const name = (id: string) => players.find((p) => p.id === id)?.name ?? '?';
  const minP = config.minPlayers ?? 3;

  const newRound = (base: S) => {
    hostClearSecrets();
    const a = config.assign(players, { categories: base.categories, specials: Math.min(base.specials, maxSpecials), hint: base.hint });
    setGuessOk(null);
    set({ ...base, started: true, round: base.round + 1, phase: 'distribute', a, order: shuffle(players.map((p) => p.id)), timer: idleTimer(base.discussionSec), votes: {}, accused: [], caught: false, outcome: '' });
  };

  const score = (caught: boolean, specialGuessed: boolean) => {
    const a = s.a!;
    const specials = a.special;
    let outcome: string;
    if (config.resolution === 'guess') {
      if (caught) {
        specials.forEach((id) => addScore(id, 2));
        outcome = `${specials.map(name).join(', ')} hat es herausgefunden! +2`;
      } else {
        players.filter((p) => !specials.includes(p.id)).forEach((p) => addScore(p.id, 1));
        outcome = `Nicht herausgefunden – alle anderen bekommen +1.`;
      }
    } else if (caught && !specialGuessed) {
      players.filter((p) => !specials.includes(p.id)).forEach((p) => addScore(p.id, 1));
      outcome = `Enttarnt! Die Gruppe gewinnt (+1 für alle außer ${specials.map(name).join(', ')}).`;
    } else if (caught && specialGuessed) {
      specials.forEach((id) => addScore(id, 1));
      outcome = `Enttarnt – aber ${specials.map(name).join(', ')} hat richtig geraten und rettet sich (+1)!`;
    } else {
      specials.forEach((id) => addScore(id, 2));
      outcome = `${config.specialName} gewinnt! ${specials.map(name).join(', ')} bleibt unentdeckt (+2).`;
    }
    logHistory(gameId, `${def.name} Runde ${s.round}: ${outcome}`);
    playSound(caught ? 'success' : 'fail');
    set({ ...s, phase: 'end', caught, outcome });
  };

  if (!s.started) {
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          {players.length < minP && <Notice tone="warn">Für dieses Spiel braucht ihr mindestens {minP} Personen.</Notice>}
          {config.categories && (
            <div className="my-4">
              <div className="text-sm font-semibold mb-2">Kategorien</div>
              <Chips options={config.categories} selected={s.categories} onToggle={(o) => set({ ...s, categories: s.categories.includes(o) ? s.categories.filter((x) => x !== o) : [...s.categories, o] })} />
            </div>
          )}
          {maxSpecials > 1 && (
            <div className="flex items-center justify-between py-3">
              <span className="font-medium">Anzahl {config.specialPlural}</span>
              <Stepper value={Math.min(s.specials, maxSpecials)} min={1} max={maxSpecials} onChange={(v) => set({ ...s, specials: v })} />
            </div>
          )}
          {config.hintOption && <Toggle checked={s.hint} onChange={(v) => set({ ...s, hint: v })} label={config.hintOption} />}
          <div className="flex items-center justify-between py-3">
            <span className="font-medium">Diskussionszeit</span>
            <Stepper value={s.discussionSec} min={30} max={600} step={30} suffix="s" onChange={(v) => set({ ...s, discussionSec: v })} />
          </div>
          <Button size="lg" block className="mt-3" icon={<Play size={20} />} disabled={players.length < minP || (!!config.categories && s.categories.length === 0)} onClick={() => newRound(s)}>
            Rollen verteilen
          </Button>
        </Card>
      </GameShell>
    );
  }

  const a = s.a!;
  const screenText: Record<S['phase'], string> = {
    distribute: 'Geheime Infos werden verteilt …',
    clues: config.clueText ?? 'Hinweisrunde',
    discuss: 'Diskussion läuft!',
    vote: 'Stimmt geheim ab!',
    result: 'Auflösung …',
    guess: 'Letzte Chance …',
    end: s.outcome,
  };

  return (
    <GameShell def={def} stateKey={stateKey} screen={{ title: def.name, text: a.publicText ?? screenText[s.phase], sub: `Runde ${s.round} · ${screenText[s.phase]}` }} status={<div className="text-center text-sm text-muted">Runde {s.round}</div>}>
      {s.phase === 'distribute' && (
        <PlayerPromptsFlow
          key={`${stateKey}:dist:${s.round}`}
          flowKey={`${stateKey}:dist:${s.round}`}
          heading="Jeder sieht jetzt geheim seine Information."
          prompts={players.map((p) => ({ playerId: p.id, kind: 'info' as const, ...a.secrets[p.id] }))}
          onComplete={() => set({ ...s, phase: config.clueText ? 'clues' : 'discuss', timer: config.clueText ? s.timer : startTimer(s.discussionSec) })}
        />
      )}

      {s.phase === 'clues' && (
        <Card>
          {a.publicText && <BigCard className="mb-4">{a.publicText}</BigCard>}
          <h3 className="text-xl font-black mb-1">Hinweisrunde</h3>
          <p className="text-muted mb-4">{config.clueText}</p>
          <ol className="grid gap-2 mb-5">
            {s.order.map((id, i) => {
              const p = players.find((x) => x.id === id);
              return p ? (
                <li key={id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2">
                  <span className="w-7 text-center font-black text-muted">{i + 1}</span>
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={30} />
                  <span className="font-semibold">{p.name}</span>
                </li>
              ) : null;
            })}
          </ol>
          <Button block size="lg" onClick={() => set({ ...s, phase: 'discuss', timer: startTimer(s.discussionSec) })}>Alle waren dran – Diskussion starten</Button>
        </Card>
      )}

      {s.phase === 'discuss' && (
        <Card className="text-center">
          {a.publicText && <BigCard className="mb-4">{a.publicText}</BigCard>}
          <h3 className="text-xl font-black mb-1">{config.resolution === 'vote' ? 'Diskutiert!' : 'Fragerunde'}</h3>
          <p className="text-muted mb-4">
            {config.resolution === 'vote'
              ? `Wer könnte ${config.specialName === 'Spion' ? 'der Spion' : config.specialName === 'Lügner' ? 'gelogen haben' : `der ${config.specialName}`} sein? Stellt Fragen, verdächtigt, verteidigt euch.`
              : config.guessQuestion}
          </p>
          <Countdown timer={s.timer} onChange={(t) => set({ ...s, timer: t })} />
          <Button block size="lg" className="mt-5" onClick={() => set({ ...s, phase: config.resolution === 'vote' ? 'vote' : 'guess' })}>
            {config.resolution === 'vote' ? 'Zur geheimen Abstimmung' : 'Zur Auflösung'}
          </Button>
          <RevealAgain players={players} getSecret={(id) => a.secrets[id] ?? null} />
        </Card>
      )}

      {s.phase === 'vote' && (
        <PlayerPromptsFlow
          key={`${stateKey}:vote:${s.round}`}
          flowKey={`${stateKey}:vote:${s.round}`}
          heading={`Wer ist ${config.specialName === 'Lügner' ? 'der Lügner' : config.specialName === 'Spion' ? 'der Spion' : config.specialName === 'Undercover' ? 'undercover' : 'der ' + config.specialName}?`}
          prompts={players.map((p) => ({
            playerId: p.id,
            title: 'Geheime Abstimmung',
            text: `Wen verdächtigst du?`,
            kind: 'choice' as const,
            options: players.filter((x) => x.id !== p.id).map((x) => ({ id: x.id, label: x.name })),
            confirmLabel: 'Stimme abgeben',
          }))}
          onComplete={(res) => {
            const votes: Record<string, number> = {};
            Object.values(res).forEach((r) => r.choice && (votes[r.choice] = (votes[r.choice] ?? 0) + 1));
            const max = Math.max(0, ...Object.values(votes));
            const accused = Object.keys(votes).filter((k) => votes[k] === max && max > 0);
            set({ ...s, phase: 'result', votes, accused });
          }}
        />
      )}

      {s.phase === 'result' && (
        <Card className="anim-pop">
          <h3 className="text-xl font-black text-center mb-3">Abstimmungsergebnis</h3>
          <div className="grid gap-2 mb-4">
            {Object.entries(s.votes).sort((x, y) => y[1] - x[1]).map(([id, n]) => (
              <div key={id} className="flex justify-between rounded-2xl bg-surface-2 px-4 py-2"><span className="font-semibold">{name(id)}</span><b>{n} Stimme{n === 1 ? '' : 'n'}</b></div>
            ))}
          </div>
          {s.accused.length !== 1 ? (
            <Notice tone="warn">Kein eindeutiges Ergebnis (Gleichstand) – {config.specialName} kommt davon!</Notice>
          ) : (
            <p className="text-center text-lg mb-2">Die Gruppe beschuldigt <b>{name(s.accused[0])}</b>.</p>
          )}
          <Button
            block
            size="lg"
            className="mt-4"
            onClick={() => {
              const caught = s.accused.length === 1 && a.special.includes(s.accused[0]);
              if (caught && config.specialCanGuess) set({ ...s, phase: 'guess', caught: true });
              else score(caught, false);
            }}
          >
            Auflösen
          </Button>
        </Card>
      )}

      {s.phase === 'guess' && (
        <Card className="text-center anim-pop">
          {config.resolution === 'vote' ? (
            <>
              <div className="text-5xl mb-2">🎯</div>
              <h3 className="text-xl font-black mb-2">{a.special.map(name).join(', ')} {a.special.length > 1 ? 'sind' : 'ist'} enttarnt!</h3>
              <p className="text-muted mb-4">{config.specialCanGuess}</p>
              <p className="text-sm mb-4">(Erst raten lassen, dann auflösen: <b>{a.reveal}</b> – nur antippen, wenn geraten wurde.)</p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => score(true, false)}>Falsch geraten</Button>
                <Button variant="success" onClick={() => score(true, true)}>Richtig geraten</Button>
              </div>
            </>
          ) : (
            <>
              <h3 className="text-xl font-black mb-2">{config.guessQuestion}</h3>
              <p className="text-muted mb-4">Lösung: <b>{a.reveal}</b></p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => setGuessOk(false)}>Nein</Button>
                <Button variant="success" onClick={() => setGuessOk(true)}>Ja!</Button>
              </div>
              {guessOk !== null && <Button block size="lg" className="mt-3" onClick={() => score(guessOk, false)}>Punkte vergeben</Button>}
            </>
          )}
        </Card>
      )}

      {s.phase === 'end' && (
        <Card className="text-center anim-pop">
          <div className="text-5xl mb-2">{s.caught ? '🎉' : '😈'}</div>
          <h3 className="text-xl font-black mb-2">{s.outcome}</h3>
          <p className="text-muted mb-1">{config.specialPlural}: <b className="text-ink">{a.special.map(name).join(', ')}</b></p>
          <p className="text-muted mb-5">{a.reveal}</p>
          <Button block size="lg" onClick={() => newRound(s)}>Neue Runde</Button>
        </Card>
      )}
    </GameShell>
  );
}
