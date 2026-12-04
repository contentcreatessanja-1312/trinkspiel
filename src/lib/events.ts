import { PHOTO_TEMPLATES, SURPRISE_TEMPLATES, type SurpriseTemplate, type SurpriseType } from '@/games/content/events';
import { QUIZ_MC } from '@/games/content/quiz';
import { allGames } from '@/games/lookup';
import { pick, shuffle } from '@/lib/random';
import { uid } from '@/lib/id';
import type { PhotoChallenge, Player } from '@/types';

export interface EventContext {
  players: Player[];
  /** Bereits genutzte Ereignis-IDs dieses Abends */
  used: string[];
  /** Bereits gespielte Spiele */
  played: string[];
  /** Profile, die nicht für Personen-Fotos ausgewählt werden möchten */
  photoOptOut: (p: Player) => boolean;
  customPhoto: string[];
  customSurprise: string[];
  /** Stimmung gedämpft → nur ruhige Ereignisse */
  calmOnly: boolean;
}

function fill(text: string, chosen: Player[]): string {
  return text.replace('{A}', chosen[0]?.name ?? 'Eine Person').replace('{B}', chosen[1]?.name ?? 'eine weitere Person').replace('{C}', chosen[2]?.name ?? 'noch jemand');
}

function freshFirst<T extends { id: string }>(list: T[], used: string[]): T[] {
  const unused = list.filter((x) => !used.includes(x.id));
  return shuffle(unused.length ? unused : list);
}

/** Wählt eine Foto-Challenge – abwechselnd Gruppe / Personen / Kreativ, ohne Wiederholung. */
export function buildPhotoChallenge(ctx: EventContext, kindHint?: PhotoChallenge['kind']): { challenge: PhotoChallenge; usedId: string } {
  const eligible = ctx.players.filter((p) => !ctx.photoOptOut(p));
  const custom = ctx.customPhoto.map((t, i) => ({ id: 'ph-c' + i + ':' + t.slice(0, 20), kind: 'frei' as const, people: 0 as const, title: 'Eigene Foto-Challenge', text: t }));
  let pool = [...PHOTO_TEMPLATES, ...custom].filter((t) => t.people === 0 || t.people <= eligible.length);
  if (kindHint) { const k = pool.filter((t) => t.kind === kindHint); if (k.length) pool = k; }
  // Abwechslung: zuletzt genutzte Art vermeiden
  const lastKind = [...ctx.used].reverse().map((u) => PHOTO_TEMPLATES.find((t) => t.id === u)?.kind).find(Boolean);
  const varied = pool.filter((t) => t.kind !== lastKind);
  const t = freshFirst(varied.length ? varied : pool, ctx.used)[0];
  const chosen = t.people > 0 ? shuffle(eligible).slice(0, t.people) : [];
  return {
    usedId: t.id,
    challenge: { id: uid('pc_'), kind: t.kind, title: t.title, text: fill(t.text, chosen), playerIds: chosen.map((p) => p.id), names: chosen.map((p) => p.name) },
  };
}

export interface Surprise {
  id: string;
  usedId: string;
  type: SurpriseType;
  title: string;
  text: string;
  playerIds: string[];
  names: string[];
  seconds?: number;
  gameId?: string;
  quiz?: { q: string; options: string[]; answer: string };
}

const TYPES: SurpriseType[] = ['minispiel', 'gruppe', 'quiz', 'kreativ', 'duell', 'aktion', 'foto'];
const CALM_TYPES: SurpriseType[] = ['gruppe', 'quiz', 'aktion'];

/** Zufälliges Überraschungsereignis, das zu Gruppe, Stimmung und bisherigem Abend passt. */
export function buildSurprise(ctx: EventContext, forcedType?: SurpriseType): Surprise {
  const lastTypes = ctx.used.filter((u) => u.startsWith('type:')).slice(-2).map((u) => u.slice(5));
  let types = ctx.calmOnly ? CALM_TYPES : TYPES;
  if (ctx.players.length < 2) types = types.filter((t) => t !== 'duell');
  const candidates = types.filter((t) => !lastTypes.includes(t));
  const type = forcedType ?? pick(candidates.length ? candidates : types);
  const base = { id: uid('su_'), playerIds: [] as string[], names: [] as string[] };

  if (type === 'minispiel') {
    const n = ctx.players.length;
    const games = allGames().filter((g) => g.category !== 'doerfchen' && g.minPlayers <= n && g.durationMin[0] <= 10 && (!ctx.calmOnly || g.category === 'klassiker'));
    const fresh = games.filter((g) => !ctx.played.includes(g.id) && !ctx.used.includes('game:' + g.id));
    const g = pick(fresh.length ? fresh : games);
    return { ...base, usedId: 'game:' + g.id, type, title: `${g.emoji} ${g.name}`, text: `Spontane Runde! ${g.short} Ihr habt es heute noch nicht gespielt – Lust auf eine kurze Partie?`, gameId: g.id };
  }
  if (type === 'quiz') {
    const idx = shuffle([...QUIZ_MC.keys()]).find((i) => !ctx.used.includes('quiz:' + i)) ?? 0;
    const q = QUIZ_MC[idx];
    return { ...base, usedId: 'quiz:' + idx, type, title: `Blitz-Quiz · ${q.cat}`, text: 'Alle raten gleichzeitig – wer zuerst richtig ruft, bekommt den Applaus.', quiz: { q: q.q, options: shuffle([q.a, ...q.wrong]), answer: q.a } };
  }
  if (type === 'foto') {
    const { challenge, usedId } = buildPhotoChallenge(ctx);
    return { ...base, usedId, type, title: challenge.title, text: challenge.text, playerIds: challenge.playerIds, names: challenge.names };
  }
  const customs: SurpriseTemplate[] = type === 'gruppe' ? ctx.customSurprise.map((t, i) => ({ id: 'sg-c' + i + ':' + t.slice(0, 20), type: 'gruppe' as const, people: 0 as const, title: 'Eigene Gruppenaufgabe', text: t, calm: true })) : [];
  let pool = [...SURPRISE_TEMPLATES, ...customs].filter((t) => t.type === type && t.people <= ctx.players.length);
  if (ctx.calmOnly) pool = pool.filter((t) => t.calm);
  if (!pool.length) pool = SURPRISE_TEMPLATES.filter((t) => t.calm && t.people === 0);
  const t = freshFirst(pool, ctx.used)[0];
  const chosen = t.people > 0 ? shuffle(ctx.players).slice(0, t.people) : [];
  return { ...base, usedId: t.id, type: t.type, title: t.title, text: fill(t.text, chosen), playerIds: chosen.map((p) => p.id), names: chosen.map((p) => p.name), seconds: t.seconds };
}
