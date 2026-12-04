import { describe, expect, it } from 'vitest';
import '@/games/registry';
import { allGames, getGame } from '@/games/lookup';
import { CATEGORIES } from '@/games/types';

describe('Spielekatalog', () => {
  const games = allGames();
  it('enthält mindestens 50 Spiele mit eindeutigen IDs', () => {
    expect(games.filter((g) => g.category !== 'doerfchen').length).toBeGreaterThanOrEqual(50);
    expect(new Set(games.map((g) => g.id)).size).toBe(games.length);
  });
  it('jedes Spiel hat Kategorie, Regeln und eine Komponente', () => {
    const cats = new Set(CATEGORIES.map((c) => c.id));
    for (const g of games) {
      expect(cats.has(g.category), g.id).toBe(true);
      expect(g.howTo.length, g.id).toBeGreaterThan(0);
      expect(g.minPlayers, g.id).toBeLessThanOrEqual(g.maxPlayers);
      expect(getGame(g.id)).toBe(g);
    }
  });
});
