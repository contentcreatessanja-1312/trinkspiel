import { useState } from 'react';
import { useGameState, useSession } from '@/store/session';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AnswerModePicker } from '@/components/game/AnswerMode';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { TurnBadge } from '../engines/common';

interface S { turn: number; phase: 'tell' | 'vote' | 'reveal' | 'result'; secret: boolean; votes: Record<string, string>; result: string }

const OPTS = [{ id: '1', label: 'Aussage 1' }, { id: '2', label: 'Aussage 2' }, { id: '3', label: 'Aussage 3' }];

export function TwoTruths({ gameId, stateKey, players }: GameProps) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const [s, set] = useGameState<S>(stateKey + ':ttl', { turn: 0, phase: 'tell', secret: true, votes: {}, result: '' });
  const [openVotes, setOpenVotes] = useState<Record<string, string>>({});
  const teller = players[s.turn % players.length];
  const guessers = players.filter((p) => p.id !== teller?.id);

  const reveal = (lie: string) => {
    const votes = s.secret ? s.votes : openVotes;
    const right = Object.entries(votes).filter(([, v]) => v === lie).map(([k]) => k);
    const fooled = Object.keys(votes).length - right.length;
    right.forEach((id) => addScore(id, 1));
    if (teller) addScore(teller.id, fooled);
    const result = `Die Lüge war Aussage ${lie}. ${right.length ? `Richtig: ${right.map((id) => players.find((p) => p.id === id)?.name).join(', ')} (+1).` : 'Niemand hat es erkannt!'} ${teller?.name} hat ${fooled} Person(en) getäuscht (+${fooled}).`;
    logHistory(gameId, `${def.name}: ${teller?.name} – ${result}`);
    playSound('success');
    set({ ...s, phase: 'result', result });
  };

  if (!teller) return null;
  return (
    <GameShell def={def} stateKey={stateKey} screen={{ title: def.name, text: `${teller.name} erzählt drei Aussagen – eine ist gelogen!`, sub: s.phase === 'vote' ? 'Stimmt ab: Welche ist die Lüge?' : undefined }}>
      <TurnBadge players={[teller]} label="erzählt" />
      {s.phase === 'tell' && (
        <Card>
          <p className="text-lg mb-3">{teller.name} nennt drei Aussagen über sich: <b>zwei wahre und eine Lüge</b>. Nummeriert sie laut mit 1, 2, 3.</p>
          <AnswerModePicker
            value={s.secret ? 'handy' : 'laut'}
            onChange={(v) => set({ ...s, secret: v === 'handy' })}
            handyHint="Alle tippen geheim, welche Aussage gelogen ist – die App zählt die Treffer."
            lautHint="Alle zeigen offen per Handzeichen – ihr tragt die Tipps danach ein."
          />
          <Button block size="lg" className="mt-3" onClick={() => { setOpenVotes({}); set({ ...s, phase: 'vote', votes: {} }); }}>Alle Aussagen gehört – abstimmen</Button>
        </Card>
      )}
      {s.phase === 'vote' && s.secret && (
        <PlayerPromptsFlow
          key={`${stateKey}:ttlv:${s.turn}`}
          flowKey={`${stateKey}:ttlv:${s.turn}`}
          heading="Welche Aussage ist gelogen?"
          prompts={guessers.map((p) => ({ playerId: p.id, title: `Welche Aussage von ${teller.name} ist gelogen?`, kind: 'choice' as const, options: OPTS, confirmLabel: 'Tipp abgeben' }))}
          onComplete={(res) => set({ ...s, phase: 'reveal', votes: Object.fromEntries(Object.entries(res).filter(([, r]) => r.choice).map(([k, r]) => [k, r.choice!])) })}
        />
      )}
      {s.phase === 'vote' && !s.secret && (
        <Card>
          <p className="font-semibold mb-3">Wer tippt auf welche Aussage?</p>
          {guessers.map((p) => (
            <div key={p.id} className="flex items-center gap-2 py-1.5">
              <span className="flex-1 font-semibold">{p.name}</span>
              {OPTS.map((o) => (
                <button key={o.id} onClick={() => setOpenVotes({ ...openVotes, [p.id]: o.id })} className={`w-11 h-11 rounded-xl font-black border ${openVotes[p.id] === o.id ? 'bg-[#2563eb] border-[#3b82f6]' : 'bg-surface-2 border-line'}`}>{o.id}</button>
              ))}
            </div>
          ))}
          <Button block size="lg" className="mt-3" onClick={() => set({ ...s, phase: 'reveal' })}>Weiter</Button>
        </Card>
      )}
      {s.phase === 'reveal' && (
        <Card className="text-center">
          <p className="text-lg mb-4">{teller.name}, welche Aussage war gelogen?</p>
          <div className="grid grid-cols-3 gap-3">{OPTS.map((o) => <Button key={o.id} size="xl" onClick={() => reveal(o.id)}>{o.id}</Button>)}</div>
        </Card>
      )}
      {s.phase === 'result' && (
        <Card className="text-center anim-pop">
          <div className="text-5xl mb-2">🤥</div>
          <p className="text-lg font-semibold mb-5">{s.result}</p>
          <Button block size="lg" onClick={() => set({ ...s, phase: 'tell', turn: s.turn + 1, votes: {}, result: '' })}>Nächste Person</Button>
        </Card>
      )}
    </GameShell>
  );
}
