import { getGame } from '@/games/lookup';
import type { Evening, ID, PhotoMeta } from '@/types';

export interface ProfileStats {
  evenings: number;
  gamesPlayed: number;
  distinctGames: number;
  gameWins: number;
  eveningWins: number;
  podiums: number;
  points: number;
  photos: number;
  favoriteGame: { gameId: string; name: string; emoji: string; count: number } | null;
  lastEveningAt: number | null;
  winsByGame: Record<string, number>;
}

/** Spieler-ID dieser Person an einem Abend (über das Profil verknüpft). */
function playerIdIn(e: Evening, profileId: ID): string | undefined {
  return e.participants.find((p) => p.profileId === profileId)?.playerId;
}

export function profileStats(profileId: ID, evenings: Evening[], photos: PhotoMeta[]): ProfileStats {
  const st: ProfileStats = { evenings: 0, gamesPlayed: 0, distinctGames: 0, gameWins: 0, eveningWins: 0, podiums: 0, points: 0, photos: 0, favoriteGame: null, lastEveningAt: null, winsByGame: {} };
  const playedCount: Record<string, number> = {};
  for (const e of evenings) {
    const pid = playerIdIn(e, profileId);
    if (!pid) continue;
    const part = e.participants.find((p) => p.playerId === pid)!;
    st.evenings++;
    st.points += Math.max(0, part.score);
    st.lastEveningAt = Math.max(st.lastEveningAt ?? 0, e.startedAt);
    if (e.scoringEnabled && part.place === 1 && part.score > 0) st.eveningWins++;
    if (e.scoringEnabled && part.place <= 3 && part.score > 0) st.podiums++;
    for (const g of e.games) {
      st.gamesPlayed++;
      playedCount[g.gameId] = (playedCount[g.gameId] ?? 0) + 1;
      if (g.winners.includes(pid)) {
        st.gameWins++;
        st.winsByGame[g.gameId] = (st.winsByGame[g.gameId] ?? 0) + 1;
      }
    }
  }
  st.distinctGames = Object.keys(playedCount).length;
  const fav = Object.entries(playedCount).sort((a, b) => b[1] - a[1])[0];
  if (fav) {
    const def = getGame(fav[0]);
    st.favoriteGame = { gameId: fav[0], name: def?.name ?? fav[0], emoji: def?.emoji ?? '🎲', count: fav[1] };
  }
  st.photos = photos.filter((p) => p.profileIds.includes(profileId)).length;
  return st;
}

const QUIZ = ['quiz-battle', 'wahr-oder-falsch', 'schaetzduell', 'quiz-roulette', 'filmzitate', 'songtext'];
const BLUFF = ['perfekter-bluff', 'zwei-wahrheiten', 'wer-luegt', 'imposter', 'spion', 'werwolf', 'mafia', 'alibi', 'geheimes-wort', 'psychiater', 'geheime-mission'];
const FAST = ['fuenf-sekunden', 'abc-challenge', 'woerterkette', 'kategorien-duell', 'stadt-land-fluss', 'tabu', 'erklaere-das-wort'];

function winsIn(st: ProfileStats, ids: string[]): number {
  return ids.reduce((s, id) => s + (st.winsByGame[id] ?? 0), 0);
}
function winsInCategory(st: ProfileStats, cat: string): number {
  return Object.entries(st.winsByGame).reduce((s, [id, n]) => s + (getGame(id)?.category === cat ? n : 0), 0);
}

export interface AchievementDef {
  id: string;
  emoji: string;
  title: string;
  description: string;
  metric: (s: ProfileStats) => number;
  /** Bronze, Silber, Gold */
  tiers: [number, number, number];
}

/** Ausschließlich positive Erfolge – keine Verlierer-Ranglisten. */
export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'stammgast', emoji: '🎉', title: 'Stammgast', description: 'Bei Spieleabenden dabei gewesen', metric: (s) => s.evenings, tiers: [1, 5, 20] },
  { id: 'gewinner', emoji: '🏆', title: 'Häufigster Gewinner', description: 'Spieleabende als Tagessieger:in beendet', metric: (s) => s.eveningWins, tiers: [1, 3, 10] },
  { id: 'quiz', emoji: '🧠', title: 'Quiz-König', description: 'Quiz- und Wissensspiele gewonnen', metric: (s) => winsIn(s, QUIZ), tiers: [1, 5, 15] },
  { id: 'bluff', emoji: '🎭', title: 'Bluff-Meister', description: 'Bluff- und Rollenspiele gewonnen', metric: (s) => winsIn(s, BLUFF), tiers: [1, 5, 15] },
  { id: 'kreativ', emoji: '🎨', title: 'Kreativster Spieler', description: 'Kreativspiele gewonnen', metric: (s) => winsInCategory(s, 'kreativ'), tiers: [1, 5, 15] },
  { id: 'schnell', emoji: '⚡', title: 'Schnellster Denker', description: 'Schnelligkeits- und Wortspiele gewonnen', metric: (s) => winsIn(s, FAST), tiers: [1, 5, 15] },
  { id: 'foto', emoji: '📸', title: 'Meister der Foto-Challenges', description: 'Auf Erinnerungsfotos verewigt', metric: (s) => s.photos, tiers: [1, 10, 30] },
  { id: 'allrounder', emoji: '🌈', title: 'Allrounder', description: 'Verschiedene Spiele ausprobiert', metric: (s) => s.distinctGames, tiers: [5, 15, 30] },
  { id: 'treppchen', emoji: '🥉', title: 'Treppchen-Stammgast', description: 'Einen Abend auf dem Podest beendet', metric: (s) => s.podiums, tiers: [1, 5, 15] },
  { id: 'punkte', emoji: '⭐', title: 'Punktesammler', description: 'Punkte über alle Abende gesammelt', metric: (s) => s.points, tiers: [25, 150, 500] },
];

export interface AchievementState {
  def: AchievementDef;
  value: number;
  /** 0 = noch nicht freigeschaltet, 1–3 = Bronze/Silber/Gold */
  tier: 0 | 1 | 2 | 3;
  next: number | null;
}

export const TIER_LABEL = ['Noch offen', 'Bronze', 'Silber', 'Gold'] as const;

export function achievements(st: ProfileStats): AchievementState[] {
  return ACHIEVEMENTS.map((def) => {
    const value = def.metric(st);
    const tier = (def.tiers.filter((t) => value >= t).length as 0 | 1 | 2 | 3);
    return { def, value, tier, next: tier < 3 ? (def.tiers as number[])[tier] : null };
  });
}

export interface GroupReview {
  evenings: number;
  games: number;
  photos: number;
  hours: number;
  topGames: Array<{ gameId: string; name: string; emoji: string; count: number }>;
  /** Positive Titel – jede Person höchstens einmal */
  honors: Array<{ title: string; emoji: string; name: string; detail: string }>;
}

/** Rückblick für eine Gruppe – nur positive Auszeichnungen, keine Schlusslichter. */
export function groupReview(evenings: Evening[], photos: PhotoMeta[]): GroupReview {
  const count: Record<string, number> = {};
  let ms = 0;
  for (const e of evenings) {
    ms += Math.max(0, e.endedAt - e.startedAt);
    for (const g of e.games) count[g.gameId] = (count[g.gameId] ?? 0) + 1;
  }
  const topGames = Object.entries(count)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([gameId, c]) => ({ gameId, name: getGame(gameId)?.name ?? gameId, emoji: getGame(gameId)?.emoji ?? '🎲', count: c }));

  // Personen über Profil (oder Name bei Gästen) zusammenführen
  const people = new Map<string, { name: string; evenings: number; eveningWins: number; gameWins: number; photos: number; distinct: Set<string> }>();
  for (const e of evenings) {
    for (const p of e.participants) {
      const key = p.profileId ?? 'name:' + p.name.toLowerCase();
      const cur = people.get(key) ?? { name: p.name, evenings: 0, eveningWins: 0, gameWins: 0, photos: 0, distinct: new Set<string>() };
      cur.evenings++;
      if (e.scoringEnabled && p.place === 1 && p.score > 0) cur.eveningWins++;
      for (const g of e.games) {
        cur.distinct.add(g.gameId);
        if (g.winners.includes(p.playerId)) cur.gameWins++;
      }
      people.set(key, cur);
    }
  }
  for (const ph of photos) for (const id of ph.profileIds) { const c = people.get(id); if (c) c.photos++; }

  const honors: GroupReview['honors'] = [];
  const taken = new Set<string>();
  const award = (title: string, emoji: string, metric: (x: { evenings: number; eveningWins: number; gameWins: number; photos: number; distinct: Set<string> }) => number, unit: string) => {
    const best = [...people.entries()].filter(([k]) => !taken.has(k)).map(([k, v]) => ({ k, v, m: metric(v) })).filter((x) => x.m > 0).sort((a, b) => b.m - a.m)[0];
    if (!best) return;
    taken.add(best.k);
    honors.push({ title, emoji, name: best.v.name, detail: `${best.m} ${unit}` });
  };
  award('Champion der Gruppe', '🏆', (x) => x.eveningWins, 'Tagessiege');
  award('Spiele-Profi', '🎯', (x) => x.gameWins, 'gewonnene Spiele');
  award('Fotogen', '📸', (x) => x.photos, 'Erinnerungsfotos');
  award('Entdecker:in', '🧭', (x) => x.distinct.size, 'verschiedene Spiele');
  award('Treue Seele', '💜', (x) => x.evenings, 'Spieleabende');

  return { evenings: evenings.length, games: Object.values(count).reduce((a, b) => a + b, 0), photos: photos.length, hours: Math.round((ms / 3600000) * 10) / 10, topGames, honors };
}
