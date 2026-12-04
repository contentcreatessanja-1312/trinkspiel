import { getGame } from '@/games/lookup';
import type { Evening, EveningGame, EveningParticipant, Session } from '@/types';

/** Platzierungen mit Gleichstand (1, 1, 3 …). */
export function placements(scores: Array<{ id: string; score: number }>): Record<string, number> {
  const sorted = [...scores].sort((a, b) => b.score - a.score);
  const res: Record<string, number> = {};
  sorted.forEach((s, i) => {
    res[s.id] = i > 0 && s.score === sorted[i - 1].score ? res[sorted[i - 1].id] : i + 1;
  });
  return res;
}

export function gameWinners(scores: Record<string, number>): string[] {
  const max = Math.max(0, ...Object.values(scores));
  if (max <= 0) return [];
  return Object.keys(scores).filter((k) => scores[k] === max);
}

/** Baut aus einer (laufenden oder beendeten) Runde den dauerhaften Abend-Eintrag. */
export function buildEvening(s: Session, endedAt = Date.now()): Evening {
  const place = placements(s.players.map((p) => ({ id: p.id, score: s.scores[p.id] ?? 0 })));
  const participants: EveningParticipant[] = s.players
    .map((p) => ({ playerId: p.id, profileId: p.profileId, name: p.name, color: p.color, avatar: p.avatar, score: s.scores[p.id] ?? 0, place: place[p.id] ?? s.players.length }))
    .sort((a, b) => a.place - b.place);
  const playedIds = s.played?.length ? s.played : [];
  const games: EveningGame[] = playedIds.map((id) => {
    const def = getGame(id);
    const scores = s.gameScores?.[id] ?? {};
    return { gameId: id, name: def?.name ?? id, emoji: def?.emoji ?? '🎲', scores, winners: s.scoringEnabled ? gameWinners(scores) : [] };
  });
  return {
    id: s.id,
    groupId: s.groupId,
    groupName: s.groupName,
    mode: s.mode,
    startedAt: s.startedAt,
    endedAt,
    scoringEnabled: s.scoringEnabled,
    participants,
    games,
    history: s.history.slice(0, 100),
    timeline: [...(s.timeline ?? [])].sort((a, b) => a.at - b.at),
  };
}
