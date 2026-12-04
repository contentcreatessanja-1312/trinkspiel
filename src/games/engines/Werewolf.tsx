import { Play, Moon, Sun, Skull } from 'lucide-react';
import { useGameState, useSession } from '@/store/session';
import { pick, shuffle } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Stepper, Toggle } from '@/components/ui/Field';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { Countdown } from '@/components/game/Countdown';
import { idleTimer, startTimer, type TimerState } from '@/components/game/timer';
import { Avatar } from '@/components/Avatar';
import { hostClearSecrets, hostSecret, isRemote } from '@/realtime/room';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import type { PlayerPrompt } from '@/realtime/protocol';
import { Notice } from './common';
import { RevealAgain } from './RevealAgain';
import { cn } from '@/lib/cn';

type Role = 'wolf' | 'seer' | 'doctor' | 'villager';

export interface WerewolfTheme {
  wolf: string;
  wolves: string;
  seer: string;
  doctor: string;
  villager: string;
  town: string;
  wolfEmoji: string;
  kill: string;
}

export const WEREWOLF_THEME: WerewolfTheme = { wolf: 'Werwolf', wolves: 'Werwölfe', seer: 'Seherin', doctor: 'Heiler', villager: 'Dorfbewohner', town: 'Das Dorf', wolfEmoji: '🐺', kill: 'gefressen' };
export const MAFIA_THEME: WerewolfTheme = { wolf: 'Mafia', wolves: 'Mafia', seer: 'Detektiv', doctor: 'Ärztin', villager: 'Bürger', town: 'Die Stadt', wolfEmoji: '🕴️', kill: 'ausgeschaltet' };

const ROLE_DESC = (t: WerewolfTheme): Record<Role, string> => ({
  wolf: `Du gehörst zur ${t.wolves === t.wolf ? t.wolf : 'Gruppe der ' + t.wolves}. Nachts wählt ihr gemeinsam ein Opfer. Tagsüber tust du unschuldig.`,
  seer: `Du bist ${t.seer}. Jede Nacht darfst du die Rolle einer Person prüfen.`,
  doctor: `Du bist ${t.doctor}. Jede Nacht schützt du eine Person (auch dich selbst) vor dem Angriff.`,
  villager: `Du bist ${t.villager}. Finde tagsüber gemeinsam mit den anderen heraus, wer zur ${t.wolves} gehört.`,
});

interface S {
  started: boolean;
  wolvesCount: number;
  withSeer: boolean;
  withDoctor: boolean;
  revealOnDeath: boolean;
  discussionSec: number;
  roles: Record<string, Role>;
  alive: string[];
  day: number;
  phase: 'roles' | 'night' | 'dawn' | 'day' | 'dayvote' | 'dayresult' | 'over';
  visions: Record<string, string[]>;
  lastVictim: string | null;
  lastSaved: boolean;
  lastLynched: string | null;
  timer: TimerState;
  winner: 'wolves' | 'town' | null;
  log: string[];
  game: number;
}

export function Werewolf({ gameId, stateKey, players, theme }: GameProps & { theme: WerewolfTheme }) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const t = theme;
  const desc = ROLE_DESC(t);
  const roleName: Record<Role, string> = { wolf: t.wolf, seer: t.seer, doctor: t.doctor, villager: t.villager };
  const maxWolves = Math.max(1, Math.floor((players.length - 1) / 3));

  const [s, set] = useGameState<S>(stateKey + ':ww', {
    started: false,
    wolvesCount: Math.max(1, Math.floor(players.length / 4)),
    withSeer: true,
    withDoctor: players.length >= 6,
    revealOnDeath: true,
    discussionSec: 180,
    roles: {},
    alive: [],
    day: 0,
    phase: 'roles',
    visions: {},
    lastVictim: null,
    lastSaved: false,
    lastLynched: null,
    timer: idleTimer(180),
    winner: null,
    log: [],
    game: 0,
  });

  const nm = (id: string | null) => players.find((p) => p.id === id)?.name ?? '?';
  const alivePlayers = players.filter((p) => s.alive.includes(p.id));

  const setup = () => {
    hostClearSecrets();
    const ids = shuffle(players.map((p) => p.id));
    const roles: Record<string, Role> = {};
    const w = Math.min(s.wolvesCount, maxWolves);
    ids.forEach((id, i) => {
      roles[id] = i < w ? 'wolf' : i === w && s.withSeer ? 'seer' : i === w + (s.withSeer ? 1 : 0) && s.withDoctor ? 'doctor' : 'villager';
    });
    set({ ...s, started: true, roles, alive: players.map((p) => p.id), day: 1, phase: 'roles', visions: {}, lastVictim: null, lastLynched: null, winner: null, log: [], game: s.game + 1 });
  };

  const checkWin = (alive: string[], roles: Record<string, Role>): 'wolves' | 'town' | null => {
    const wolves = alive.filter((id) => roles[id] === 'wolf').length;
    if (wolves === 0) return 'town';
    if (wolves >= alive.length - wolves) return 'wolves';
    return null;
  };

  const endGame = (winner: 'wolves' | 'town', base: Partial<S>) => {
    const winners = players.filter((p) => (winner === 'wolves') === (s.roles[p.id] === 'wolf'));
    winners.forEach((p) => addScore(p.id, 2));
    logHistory(gameId, `${def.name}: ${winner === 'wolves' ? t.wolves : t.town} gewinnt`);
    playSound(winner === 'town' ? 'success' : 'fail');
    set({ ...s, ...base, phase: 'over', winner });
  };

  const secretFor = (id: string) => {
    const r = s.roles[id];
    if (!r) return null;
    const mates = r === 'wolf' ? players.filter((p) => s.roles[p.id] === 'wolf' && p.id !== id).map((p) => p.name) : [];
    const vis = s.visions[id] ?? [];
    return {
      title: 'Deine geheime Rolle',
      secret: `${r === 'wolf' ? t.wolfEmoji : r === 'seer' ? '🔮' : r === 'doctor' ? '🩺' : '🏡'} ${roleName[r]}`,
      text: desc[r] + (mates.length ? `\n\nMitverschwörer: ${mates.join(', ')}` : '') + (vis.length ? `\n\nDeine Erkenntnisse:\n${vis.join('\n')}` : ''),
    };
  };

  if (!s.started) {
    return (
      <GameShell def={def} stateKey={stateKey}>
        <Card>
          <p className="text-muted mb-4">{def.description}</p>
          {players.length < 5 && <Notice tone="warn">Für {def.name} braucht ihr mindestens 5 Personen.</Notice>}
          <div className="flex items-center justify-between py-3">
            <span className="font-medium">Anzahl {t.wolves}</span>
            <Stepper value={Math.min(s.wolvesCount, maxWolves)} min={1} max={maxWolves} onChange={(v) => set({ ...s, wolvesCount: v })} />
          </div>
          <Toggle checked={s.withSeer} onChange={(v) => set({ ...s, withSeer: v })} label={`Mit ${t.seer}`} hint="Prüft nachts die Rolle einer Person." />
          <Toggle checked={s.withDoctor} onChange={(v) => set({ ...s, withDoctor: v })} label={`Mit ${t.doctor}`} hint="Schützt nachts eine Person." />
          <Toggle checked={s.revealOnDeath} onChange={(v) => set({ ...s, revealOnDeath: v })} label="Rolle beim Ausscheiden aufdecken" />
          <div className="flex items-center justify-between py-3">
            <span className="font-medium">Diskussionszeit am Tag</span>
            <Stepper value={s.discussionSec} min={60} max={600} step={30} suffix="s" onChange={(v) => set({ ...s, discussionSec: v })} />
          </div>
          <Button size="lg" block className="mt-3" icon={<Play size={20} />} disabled={players.length < 5} onClick={setup}>Rollen verteilen</Button>
        </Card>
      </GameShell>
    );
  }

  const nightPrompts = (): PlayerPrompt[] =>
    alivePlayers.map((p) => {
      const r = s.roles[p.id];
      const others = alivePlayers.filter((x) => x.id !== p.id);
      const vis = s.visions[p.id] ?? [];
      if (r === 'wolf') {
        const mates = alivePlayers.filter((x) => s.roles[x.id] === 'wolf' && x.id !== p.id).map((x) => x.name);
        return { playerId: p.id, title: `Nacht ${s.day} · ${t.wolfEmoji} ${t.wolf}`, text: `Wen wollt ihr heute Nacht? ${mates.length ? `(Mitverschwörer: ${mates.join(', ')} – bei Uneinigkeit entscheidet der Zufall)` : ''}`, kind: 'choice', options: alivePlayers.filter((x) => s.roles[x.id] !== 'wolf').map((x) => ({ id: x.id, label: x.name })), confirmLabel: 'Auswählen & verbergen' };
      }
      if (r === 'seer') {
        return { playerId: p.id, title: `Nacht ${s.day} · 🔮 ${t.seer}`, text: `${vis.length ? 'Bisher: ' + vis.join(' · ') + '\n\n' : ''}Wessen Rolle willst du prüfen? Das Ergebnis erfährst du ${isRemote(p.id) ? 'sofort auf deinem Handy' : 'in deiner nächsten Nacht (oder über „Geheime Info nochmal ansehen“)'}.`, kind: 'choice', options: others.map((x) => ({ id: x.id, label: x.name })), confirmLabel: 'Prüfen & verbergen' };
      }
      if (r === 'doctor') {
        return { playerId: p.id, title: `Nacht ${s.day} · 🩺 ${t.doctor}`, text: 'Wen schützt du heute Nacht?', kind: 'choice', options: alivePlayers.map((x) => ({ id: x.id, label: x.id === p.id ? `${x.name} (ich)` : x.name })), confirmLabel: 'Schützen & verbergen' };
      }
      return { playerId: p.id, title: `Nacht ${s.day} · 🏡 ${t.villager}`, text: 'Du schläfst. Damit niemand etwas merkt: Wen findest du gerade am verdächtigsten? (zählt nicht)', kind: 'choice', options: others.map((x) => ({ id: x.id, label: x.name })), confirmLabel: 'Weiterschlafen' };
    });

  return (
    <GameShell
      def={def}
      stateKey={stateKey}
      screen={{ title: def.name, text: s.phase === 'night' ? `🌙 Nacht ${s.day} – alle Augen zu, Aktionen geheim.` : s.phase === 'over' ? `${s.winner === 'wolves' ? t.wolves : t.town} gewinnt!` : `☀️ Tag ${s.day}`, sub: `Noch im Spiel: ${alivePlayers.map((p) => p.name).join(', ')}` }}
      status={
        <div className="flex flex-wrap justify-center gap-1.5">
          {players.map((p) => (
            <span key={p.id} className={cn('inline-flex items-center gap-1 rounded-full pl-1 pr-2.5 py-0.5 text-xs border', s.alive.includes(p.id) ? 'border-line bg-surface-2' : 'border-transparent opacity-40 line-through')}>
              <Avatar name={p.name} color={p.color} avatar={p.avatar} size={18} /> {p.name}
              {!s.alive.includes(p.id) && s.revealOnDeath && <span className="no-underline">· {roleName[s.roles[p.id]]}</span>}
            </span>
          ))}
        </div>
      }
    >
      {s.phase === 'roles' && (
        <PlayerPromptsFlow
          key={`${stateKey}:roles:${s.game}`}
          flowKey={`${stateKey}:roles:${s.game}`}
          heading="Jeder sieht jetzt geheim seine Rolle."
          prompts={players.map((p) => ({ playerId: p.id, kind: 'info' as const, ...secretFor(p.id)! }))}
          onComplete={() => set({ ...s, phase: 'night' })}
        />
      )}

      {s.phase === 'night' && (
        <div className="space-y-4">
          <Card className="text-center bg-gradient-to-b from-[#0b1030] to-[#140a35]">
            <Moon className="mx-auto mb-2 text-[#a5b4fc]" size={36} />
            <h3 className="text-xl font-black">Nacht {s.day}</h3>
            <p className="text-muted">Alle führen nacheinander geheim ihre Aktion aus. Jeder tippt etwas an – so verrät niemand seine Rolle.</p>
          </Card>
          <PlayerPromptsFlow
            key={`${stateKey}:night:${s.game}:${s.day}`}
            flowKey={`${stateKey}:night:${s.game}:${s.day}`}
            prompts={nightPrompts()}
            onComplete={(res) => {
              const wolfVotes: Record<string, number> = {};
              let protectedId: string | null = null;
              const visions = { ...s.visions };
              for (const [pid, r] of Object.entries(res)) {
                const role = s.roles[pid];
                if (!r.choice) continue;
                if (role === 'wolf') wolfVotes[r.choice] = (wolfVotes[r.choice] ?? 0) + 1;
                if (role === 'doctor') protectedId = r.choice;
                if (role === 'seer') {
                  const line = `${nm(r.choice)} ist ${s.roles[r.choice] === 'wolf' ? `${t.wolfEmoji} ${t.wolf}!` : 'harmlos.'}`;
                  visions[pid] = [...(visions[pid] ?? []), `Nacht ${s.day}: ${line}`];
                  if (isRemote(pid)) void hostSecret(pid, `🔮 Ergebnis Nacht ${s.day}`, line);
                }
              }
              const max = Math.max(0, ...Object.values(wolfVotes));
              const top = Object.keys(wolfVotes).filter((k) => wolfVotes[k] === max && max > 0);
              const target = top.length ? pick(top) : null;
              const saved = !!target && target === protectedId;
              const victim = target && !saved ? target : null;
              const alive = victim ? s.alive.filter((id) => id !== victim) : s.alive;
              const log = [...s.log, `Nacht ${s.day}: ${victim ? `${nm(victim)} wurde ${t.kill}` : 'niemand starb'}`];
              const win = checkWin(alive, s.roles);
              if (win) return endGame(win, { alive, visions, lastVictim: victim, lastSaved: saved, log });
              playSound(victim ? 'fail' : 'success');
              set({ ...s, phase: 'dawn', alive, visions, lastVictim: victim, lastSaved: saved, log });
            }}
          />
        </div>
      )}

      {s.phase === 'dawn' && (
        <Card className="text-center anim-pop">
          <Sun className="mx-auto mb-2 text-amber-300" size={40} />
          <h3 className="text-2xl font-black mb-2">Guten Morgen, {t.town.replace(/^(Das|Die) /, '')}!</h3>
          {s.lastVictim ? (
            <p className="text-lg mb-1"><Skull className="inline mb-1" size={20} /> <b>{nm(s.lastVictim)}</b> wurde heute Nacht {t.kill}.{s.revealOnDeath && <> Rolle: <b>{roleName[s.roles[s.lastVictim]]}</b>.</>}</p>
          ) : (
            <p className="text-lg mb-1">Niemand ist heute Nacht ausgeschieden{s.lastSaved ? ' – jemand wurde gerettet! 🩺' : ''}.</p>
          )}
          <p className="text-muted mb-5">Ausgeschiedene Personen dürfen zuschauen, aber nichts verraten.</p>
          <Button block size="lg" onClick={() => set({ ...s, phase: 'day', timer: startTimer(s.discussionSec) })}>Diskussion starten</Button>
        </Card>
      )}

      {s.phase === 'day' && (
        <Card className="text-center">
          <h3 className="text-xl font-black mb-1">☀️ Tag {s.day} – Diskussion</h3>
          <p className="text-muted mb-4">Wer gehört zur {t.wolves}? Verdächtigt, verteidigt, überzeugt.</p>
          <Countdown timer={s.timer} onChange={(x) => set({ ...s, timer: x })} />
          <Button block size="lg" className="mt-5" onClick={() => set({ ...s, phase: 'dayvote' })}>Zur geheimen Abstimmung</Button>
          <RevealAgain players={alivePlayers} getSecret={secretFor} />
        </Card>
      )}

      {s.phase === 'dayvote' && (
        <PlayerPromptsFlow
          key={`${stateKey}:dayvote:${s.game}:${s.day}`}
          flowKey={`${stateKey}:dayvote:${s.game}:${s.day}`}
          heading="Wer soll ausscheiden?"
          prompts={alivePlayers.map((p) => ({
            playerId: p.id,
            title: `Tag ${s.day} · Abstimmung`,
            text: 'Wer soll heute ausscheiden?',
            kind: 'choice' as const,
            options: [...alivePlayers.filter((x) => x.id !== p.id).map((x) => ({ id: x.id, label: x.name })), { id: '__none', label: 'Enthaltung' }],
            confirmLabel: 'Stimme abgeben',
          }))}
          onComplete={(res) => {
            const votes: Record<string, number> = {};
            Object.values(res).forEach((r) => r.choice && r.choice !== '__none' && (votes[r.choice] = (votes[r.choice] ?? 0) + 1));
            const max = Math.max(0, ...Object.values(votes));
            const top = Object.keys(votes).filter((k) => votes[k] === max && max > 0);
            const lynched = top.length === 1 ? top[0] : null;
            const alive = lynched ? s.alive.filter((id) => id !== lynched) : s.alive;
            const log = [...s.log, `Tag ${s.day}: ${lynched ? `${nm(lynched)} wurde rausgewählt` : 'kein Ergebnis'}`];
            const win = checkWin(alive, s.roles);
            if (win) return endGame(win, { alive, lastLynched: lynched, log });
            set({ ...s, phase: 'dayresult', alive, lastLynched: lynched, log });
          }}
        />
      )}

      {s.phase === 'dayresult' && (
        <Card className="text-center anim-pop">
          <h3 className="text-xl font-black mb-2">Abstimmungsergebnis</h3>
          {s.lastLynched ? (
            <p className="text-lg mb-4"><b>{nm(s.lastLynched)}</b> scheidet aus.{s.revealOnDeath && <> Rolle: <b>{roleName[s.roles[s.lastLynched]]}</b>.</>}</p>
          ) : (
            <p className="text-lg mb-4">Gleichstand oder Enthaltungen – niemand scheidet aus.</p>
          )}
          <Button block size="lg" onClick={() => set({ ...s, phase: 'night', day: s.day + 1 })}>Die Nacht bricht herein 🌙</Button>
        </Card>
      )}

      {s.phase === 'over' && (
        <Card className="text-center anim-pop">
          <div className="text-6xl mb-2">{s.winner === 'wolves' ? t.wolfEmoji : '🎉'}</div>
          <h3 className="text-2xl font-black mb-3">{s.winner === 'wolves' ? `${t.wolves} gewinnt!` : `${t.town} gewinnt!`}</h3>
          <div className="grid gap-1 text-left mb-4">
            {players.map((p) => (
              <div key={p.id} className="flex justify-between rounded-xl bg-surface-2 px-3 py-2 text-sm">
                <span className={cn(!s.alive.includes(p.id) && 'line-through opacity-60')}>{p.name}</span>
                <b>{roleName[s.roles[p.id]]}</b>
              </div>
            ))}
          </div>
          <details className="text-left text-sm text-muted mb-4"><summary className="cursor-pointer">Spielverlauf</summary><ul className="mt-2 list-disc pl-5">{s.log.map((l, i) => <li key={i}>{l}</li>)}</ul></details>
          <Button block size="lg" onClick={setup}>Neues Spiel</Button>
        </Card>
      )}
    </GameShell>
  );
}
