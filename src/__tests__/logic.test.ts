import { describe, expect, it } from 'vitest';
import { normalizeAnswer, scoreSlf } from '@/games/specific/StadtLandFluss';
import { buildWish, isDuplicate, normalizeSong, validateWish } from '@/store/music';
import { summarize } from '@/store/mood';
import { drawIndex, sample, shuffle } from '@/lib/random';
import { roomCode } from '@/lib/id';

describe('Stadt, Land, Fluss', () => {
  it('normalisiert Antworten (Groß/klein, Akzente, Leerzeichen)', () => {
    expect(normalizeAnswer('  Ägypten  ')).toBe('agypten');
    expect(normalizeAnswer('Bad   Tölz')).toBe('bad tolz');
  });
  it('vergibt 20 / 10 / 5 / 0 Punkte', () => {
    const answers = { a: ['Berlin', 'Bayern'], b: ['berlin', 'Belgien'], c: ['Bremen', ''] };
    const valid = { a: [true, true], b: [true, true], c: [true, false] };
    // Kat. 0: Berlin doppelt (5+5), Bremen eindeutig (10). Kat. 1: Bayern/Belgien eindeutig (10/10), c leer.
    expect(scoreSlf(answers, valid, 2)).toEqual({ a: 15, b: 15, c: 10 });
  });
  it('einzige gültige Antwort gibt 20 Punkte, ungültige 0', () => {
    expect(scoreSlf({ a: ['Rom'], b: ['Rio'] }, { a: [true], b: [false] }, 1)).toEqual({ a: 20, b: 0 });
  });
});

describe('Musikwünsche', () => {
  const base = buildWish({ title: 'Wake Me Up', artist: 'Avicii', by: 'Max', byId: 'p1' });
  it('erkennt Duplikate unabhängig von Schreibweise und Zusätzen', () => {
    expect(normalizeSong('Wake Me Up (Radio Edit)')).toBe('wake me up');
    expect(isDuplicate([base], 'wake me up (Radio Edit)', 'AVICII')).toBe(base);
  });
  it('gespielte Songs dürfen erneut gewünscht werden', () => {
    expect(isDuplicate([{ ...base, status: 'gespielt' }], 'Wake Me Up', 'Avicii')).toBeUndefined();
  });
  it('validiert Pflichtfelder und Links', () => {
    expect(validateWish([], { title: '', artist: 'x', by: 'a' })).toMatchObject({ ok: false });
    expect(validateWish([], { title: 'x', artist: 'y', by: 'a', link: 'javascript:alert(1)' })).toMatchObject({ ok: false });
    expect(validateWish([], { title: 'x', artist: 'y', by: 'a', link: 'https://example.com' })).toBeNull();
    expect(validateWish([base], { title: 'Wake me up', artist: 'avicii', by: 'b' })).toMatchObject({ ok: false, existing: base });
  });
  it('neuer Wunsch startet mit Status „neu“ und Like des Wünschenden', () => {
    expect(base.status).toBe('neu');
    expect(base.likes).toEqual(['p1']);
  });
});

describe('Gruppenstimmung', () => {
  it('liefert nur aggregierte Werte', () => {
    const s = summarize([{ wellbeing: 8, comfort: 8, energy: 8 }, { wellbeing: 6, comfort: 6, energy: 6 }]);
    expect(s).toMatchObject({ count: 2, avgWellbeing: 7, anyConcern: false, groupConcern: false });
  });
  it('erkennt, wenn jemand nicht mehr fit ist (→ keine Trinkhinweise)', () => {
    const s = summarize([{ wellbeing: 8, comfort: 8, energy: 2 }, { wellbeing: 7, comfort: 7, energy: 7 }]);
    expect(s.anyConcern).toBe(true);
    expect(s.lowEnergy).toBe(1);
  });
  it('erkennt Unzufriedenheit mehrerer Personen', () => {
    const s = summarize([{ wellbeing: 3, comfort: 3, energy: 5 }, { wellbeing: 4, comfort: 2, energy: 5 }, { wellbeing: 9, comfort: 9, energy: 9 }]);
    expect(s.groupConcern).toBe(true);
  });
  it('kommt mit leeren Antworten klar', () => {
    expect(summarize([]).count).toBe(0);
  });
});

describe('Zufall', () => {
  it('drawIndex wiederholt nichts, bis alle Karten gezogen sind', () => {
    let used: number[] = [];
    const seen = new Set<number>();
    for (let i = 0; i < 10; i++) {
      const r = drawIndex(10, used);
      used = r.used;
      seen.add(r.index);
    }
    expect(seen.size).toBe(10);
    const next = drawIndex(10, used);
    expect(next.used).toHaveLength(1);
  });
  it('shuffle und sample behalten die Elemente', () => {
    const a = [1, 2, 3, 4, 5];
    expect([...shuffle(a)].sort()).toEqual(a);
    expect(new Set(sample(a, 3)).size).toBe(3);
  });
  it('Raumcodes haben 5 Zeichen', () => {
    expect(roomCode()).toMatch(/^[A-Z0-9]{5}$/);
  });
});
