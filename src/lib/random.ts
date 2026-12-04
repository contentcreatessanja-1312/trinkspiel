export function randInt(max: number): number {
  if (max <= 0) return 0;
  const arr = new Uint32Array(1);
  crypto.getRandomValues(arr);
  return arr[0] % max;
}

export function pick<T>(arr: readonly T[]): T {
  return arr[randInt(arr.length)];
}

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function sample<T>(arr: readonly T[], n: number): T[] {
  return shuffle(arr).slice(0, Math.max(0, Math.min(n, arr.length)));
}

/** Zieht Elemente ohne Wiederholung, bis der Pool leer ist – dann von vorn. */
export function drawIndex(total: number, used: number[]): { index: number; used: number[] } {
  if (total === 0) return { index: -1, used };
  let pool = [...Array(total).keys()].filter((i) => !used.includes(i));
  let nextUsed = used;
  if (pool.length === 0) {
    pool = [...Array(total).keys()];
    nextUsed = [];
  }
  const index = pick(pool);
  return { index, used: [...nextUsed, index] };
}

export const LETTERS = 'ABCDEFGHIJKLMNOPRSTUVWZ'.split('');
