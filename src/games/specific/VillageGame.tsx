import { useCustom, type CustomVillageGame } from '@/store/custom';
import { setDynamicResolver } from '../lookup';
import { CardGame } from '../engines/CardGame';
import type { GameDef, GameProps } from '../types';
import { Card } from '@/components/ui/Card';

export const VILLAGE_PREFIX = 'dorf:';

export function villageDef(v: CustomVillageGame): GameDef {
  return {
    id: VILLAGE_PREFIX + v.id,
    name: v.name,
    emoji: '🏡',
    category: 'doerfchen',
    short: v.description || 'Eigene Dörfchen-Variante',
    description: v.description || 'Eine eigene Variante eurer Gruppe.',
    howTo: ['Wer dran ist, zieht eine Karte.', 'Aufgabe nach euren Regeln erfüllen.'],
    rules: v.rules ? v.rules.split('\n').filter(Boolean) : ['Eure eigenen Regeln.'],
    scoring: v.scoring ? '+1 bei Erfolg.' : undefined,
    minPlayers: 2,
    maxPlayers: 20,
    durationMin: [5, 30],
    difficulty: 'leicht',
    component: VillageGame,
  };
}

export function VillageGame(props: GameProps) {
  const id = props.gameId.slice(VILLAGE_PREFIX.length);
  const v = useCustom((s) => s.village.find((x) => x.id === id));
  if (!v) return <Card>Diese Dörfchen-Variante existiert nicht mehr.</Card>;
  if (v.prompts.length === 0) return <Card>Diese Variante hat noch keine Karten. Bearbeite sie unter „Dörfchen-Spiele“.</Card>;
  return (
    <CardGame
      {...props}
      config={{
        deck: () => v.prompts.map((text) => ({ text })),
        turn: 'player',
        timer: v.turnSec > 0 ? v.turnSec : undefined,
        outcome: v.scoring ? 'success-fail' : 'none',
        instruction: v.rules.split('\n')[0] || 'Spielt nach euren Regeln.',
      }}
    />
  );
}

setDynamicResolver((gid) => {
  if (!gid.startsWith(VILLAGE_PREFIX)) return undefined;
  const v = useCustom.getState().village.find((x) => x.id === gid.slice(VILLAGE_PREFIX.length));
  return v ? villageDef(v) : undefined;
});
