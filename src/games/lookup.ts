import type { GameDef } from './types';

const map = new Map<string, GameDef>();
let dynamic: (id: string) => GameDef | undefined = () => undefined;

export function registerGames(defs: GameDef[]): void {
  for (const d of defs) map.set(d.id, d);
}
export function setDynamicResolver(fn: (id: string) => GameDef | undefined): void {
  dynamic = fn;
}
export function getGame(id: string): GameDef | undefined {
  return map.get(id) ?? dynamic(id);
}
export function allGames(): GameDef[] {
  return [...map.values()];
}
