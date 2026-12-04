import { useGameState, useSession } from '@/store/session';
import { drawIndex, shuffle } from '@/lib/random';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { GameShell } from '@/components/game/GameShell';
import { PlayerPromptsFlow } from '@/components/game/PlayerPromptsFlow';
import { getGame } from '../lookup';
import type { GameProps } from '../types';
import { BLUFF_WORDS } from '../content/bluff';
import { BigCard, Notice } from '../engines/common';

interface Def { id: string; text: string; author: string | null }
interface S {
  used: number[];
  idx: number;
  round: number;
  phase: 'ready' | 'write' | 'read' | 'vote' | 'result';
  defs: Def[];
  votes: Record<string, string>;
  summary: string[];
}

export function Bluff({ gameId, stateKey, players }: GameProps) {
  const def = getGame(gameId)!;
  const addScore = useSession((s) => s.addScore);
  const logHistory = useSession((s) => s.logHistory);
  const [s, set] = useGameState<S>(stateKey + ':bluff', { used: [], idx: -1, round: 0, phase: 'ready', defs: [], votes: {}, summary: [] });
  const w = s.idx >= 0 ? BLUFF_WORDS[s.idx] : null;
  const nm = (id: string | null) => players.find((p) => p.id === id)?.name ?? '';

  const start = () => {
    const r = drawIndex(BLUFF_WORDS.length, s.used);
    set({ ...s, used: r.used, idx: r.index, round: s.round + 1, phase: 'write', defs: [], votes: {}, summary: [] });
  };

  return (
    <GameShell def={def} stateKey={stateKey} screen={w ? { title: def.name, text: `Was bedeutet „${w.word}“?`, sub: s.phase === 'read' || s.phase === 'vote' ? s.defs.map((d, i) => `${i + 1}. ${d.text}`).join('\n') : undefined } : undefined}>
      {s.phase === 'ready' && (
        <Card className="text-center">
          <p className="text-muted mb-5">{def.description}</p>
          {players.length < 3 && <Notice tone="warn">Am meisten Spaß macht es ab 3 Personen.</Notice>}
          <Button size="xl" block className="mt-3" onClick={start}>{s.round ? 'Nächstes Wort' : 'Erstes Wort'}</Button>
        </Card>
      )}

      {w && s.phase === 'write' && (
        <div className="space-y-4">
          <BigCard tag="Was bedeutet …">{w.word}</BigCard>
          <PlayerPromptsFlow
            key={`${stateKey}:write:${s.round}`}
            flowKey={`${stateKey}:write:${s.round}`}
            heading="Jeder erfindet geheim eine glaubwürdige Erklärung."
            prompts={players.map((p) => ({ playerId: p.id, title: `Erfinde eine Bedeutung für „${w.word}“`, text: 'Klingt sie echt, fallen die anderen darauf rein! Falls du das Wort kennst: schreib trotzdem eine falsche Erklärung.', kind: 'text' as const, fields: ['Deine erfundene Bedeutung'], confirmLabel: 'Abgeben' }))}
            onComplete={(res) => {
              const fakes: Def[] = Object.entries(res).filter(([, r]) => r.values?.[0]).map(([pid, r]) => ({ id: pid, text: r.values![0], author: pid }));
              const defs = shuffle([...fakes, { id: '__real', text: w.meaning, author: null }]);
              set({ ...s, phase: 'read', defs });
            }}
          />
        </div>
      )}

      {w && s.phase === 'read' && (
        <Card>
          <h3 className="font-black text-lg mb-1">Vorlesen!</h3>
          <p className="text-sm text-muted mb-4">Eine Person liest alle Erklärungen mit ernster Stimme vor.</p>
          <ol className="grid gap-2 mb-5">
            {s.defs.map((d, i) => <li key={d.id} className="rounded-2xl bg-surface-2 px-4 py-3"><b className="mr-2 text-[#c4b5fd]">{i + 1}.</b>{d.text}</li>)}
          </ol>
          <Button block size="lg" onClick={() => set({ ...s, phase: 'vote' })}>Geheim abstimmen</Button>
        </Card>
      )}

      {w && s.phase === 'vote' && (
        <PlayerPromptsFlow
          key={`${stateKey}:bvote:${s.round}`}
          flowKey={`${stateKey}:bvote:${s.round}`}
          heading={`Welche Bedeutung von „${w.word}“ ist echt?`}
          prompts={players.map((p) => ({
            playerId: p.id,
            title: `Was bedeutet „${w.word}“ wirklich?`,
            kind: 'choice' as const,
            options: s.defs.filter((d) => d.author !== p.id).map((d) => ({ id: d.id, label: `${s.defs.indexOf(d) + 1}. ${d.text}` })),
            confirmLabel: 'Tipp abgeben',
          }))}
          onComplete={(res) => {
            const votes = Object.fromEntries(Object.entries(res).filter(([, r]) => r.choice).map(([pid, r]) => [pid, r.choice!]));
            const summary: string[] = [];
            for (const [pid, choice] of Object.entries(votes)) {
              if (choice === '__real') { addScore(pid, 2); summary.push(`${nm(pid)} lag richtig (+2)`); }
              else { addScore(choice, 1); summary.push(`${nm(pid)} fiel auf ${nm(choice)} rein (+1 für ${nm(choice)})`); }
            }
            logHistory(gameId, `Der perfekte Bluff: ${w.word}`);
            playSound('success');
            set({ ...s, phase: 'result', votes, summary });
          }}
        />
      )}

      {w && s.phase === 'result' && (
        <Card className="anim-pop">
          <h3 className="font-black text-xl text-center mb-1">„{w.word}“ bedeutet:</h3>
          <p className="text-center text-lg text-emerald-300 font-semibold mb-4">{w.meaning}</p>
          <div className="grid gap-1 text-sm mb-5">{s.summary.map((t, i) => <div key={i} className="rounded-xl bg-surface-2 px-3 py-2">{t}</div>)}</div>
          <Button block size="lg" onClick={start}>Nächstes Wort</Button>
        </Card>
      )}
    </GameShell>
  );
}
