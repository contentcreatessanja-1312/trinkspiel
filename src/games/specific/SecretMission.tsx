import { useState } from 'react';
import { useGameState, useSession } from '@/store/session';
import { shuffle, pick } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Modal';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { Avatar } from '@/components/Avatar';
import { hostClearSecrets } from '@/realtime/room';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { MISSIONS } from '../content/misc';
import { RevealAgain } from '../engines/RevealAgain';

interface S { missions: Record<string, string>; done: Record<string, number>; pending: string[]; flowRound: number; claim: string | null }

export function SecretMission({ gameId, stateKey, players }: GameProps) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const [s, set] = useGameState<S>(stateKey + ':mission', { missions: {}, done: {}, pending: [], flowRound: 0, claim: null });
  const [reset, setReset] = useState(false);

  const assignAll = () => {
    hostClearSecrets();
    const pool = shuffle(MISSIONS);
    const missions = Object.fromEntries(players.map((p, i) => [p.id, pool[i % pool.length]]));
    set({ ...s, missions, pending: players.map((p) => p.id), flowRound: s.flowRound + 1, claim: null });
  };
  const newMission = (pid: string) => {
    const taken = Object.values(s.missions);
    const free = MISSIONS.filter((m) => !taken.includes(m));
    set({ ...s, missions: { ...s.missions, [pid]: pick(free.length ? free : MISSIONS) }, pending: [pid], flowRound: s.flowRound + 1, claim: null });
  };

  const assigned = Object.keys(s.missions).length > 0;
  const claimer = players.find((p) => p.id === s.claim);

  return (
    <GameShell def={def} stateKey={stateKey} screen={{ title: def.name, text: 'Jeder hat eine geheime Mission. Unauffällig bleiben!', sub: 'Mission erfüllt? Melde dich beim Hauptgerät.' }}>
      {!assigned && (
        <Card className="text-center">
          <p className="text-muted mb-5">{def.description}</p>
          <Button size="xl" block onClick={assignAll}>Missionen verteilen</Button>
        </Card>
      )}
      {assigned && s.pending.length > 0 && (
        <PlayerPromptsFlow
          key={`${stateKey}:mflow:${s.flowRound}`}
          flowKey={`${stateKey}:mflow:${s.flowRound}`}
          heading="Geheime Missionen werden verteilt."
          prompts={s.pending.map((pid) => ({ playerId: pid, title: 'Deine geheime Mission', secret: '🕶️ Mission', text: s.missions[pid], kind: 'info' as const }))}
          onComplete={() => set({ ...s, pending: [] })}
        />
      )}
      {assigned && s.pending.length === 0 && (
        <div className="space-y-3">
          <Card>
            <p className="text-sm text-muted mb-3">Spielt einfach weiter – auch andere Spiele! Wer seine Mission erfüllt hat, meldet sich hier. Die Gruppe entscheidet, ob es zählt.</p>
            <div className="grid gap-2">
              {players.map((p) => (
                <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 px-3 py-2">
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={32} />
                  <span className="flex-1 font-semibold">{p.name} <span className="text-muted text-sm">· {s.done[p.id] ?? 0} erfüllt</span></span>
                  {s.missions[p.id] ? <Button size="sm" variant="secondary" onClick={() => set({ ...s, claim: p.id })}>Erfüllt!</Button> : <Button size="sm" onClick={() => newMission(p.id)}>Mission holen</Button>}
                </div>
              ))}
            </div>
          </Card>
          {claimer && (
            <Card className="anim-pop text-center">
              <p className="text-sm text-muted">Die Mission von {claimer.name} war:</p>
              <p className="text-lg font-bold my-2">„{s.missions[claimer.id]}“</p>
              <p className="mb-4">Hat es geklappt, ohne dass es jemand gemerkt hat?</p>
              <div className="grid grid-cols-2 gap-3">
                <Button variant="secondary" onClick={() => newMission(claimer.id)}>Zählt nicht</Button>
                <Button variant="success" onClick={() => {
                  addScore(claimer.id, 2);
                  logHistory(gameId, `Geheime Mission erfüllt: ${claimer.name}`);
                  playSound('success');
                  set({ ...s, done: { ...s.done, [claimer.id]: (s.done[claimer.id] ?? 0) + 1 } });
                  newMission(claimer.id);
                }}>Zählt (+2)</Button>
              </div>
            </Card>
          )}
          <RevealAgain players={players} getSecret={(id) => (s.missions[id] ? { title: 'Deine Mission', text: s.missions[id] } : null)} />
          <div className="flex justify-center"><Button variant="ghost" size="sm" onClick={() => setReset(true)}>Alle Missionen neu verteilen</Button></div>
        </div>
      )}
      <ConfirmDialog open={reset} onClose={() => setReset(false)} title="Neue Missionen für alle?" text="Alle bekommen eine neue geheime Mission." onConfirm={assignAll} />
    </GameShell>
  );
}
