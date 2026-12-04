import { useRef } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';
import { shuffle } from '@/lib/random';
import type { Difficulty, ID, Player, Session, SessionMode, TimelineEvent, TimelineType } from '@/types';
import { useEvenings } from '@/store/evenings';
import { buildEvening, gameWinners } from '@/lib/evening';
import { getGame } from '@/games/lookup';

import { PLAYER_COLORS } from '@/lib/colors';
export { PLAYER_COLORS };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 20;

export function makePlayer(name: string, index: number, extra: Partial<Player> = {}): Player {
  return { id: uid('p_'), name: name.trim(), color: PLAYER_COLORS[index % PLAYER_COLORS.length], ...extra };
}

export interface NewSessionInput {
  groupName: string;
  mode: SessionMode;
  players: Player[];
  scoringEnabled: boolean;
  difficulty: Difficulty;
  timeLimitMin: number;
  playlist: string[];
  roomCode?: string;
  groupId?: ID;
}

interface SessionState {
  session: Session | null;
  /** Gespeicherte, beendete Runden (nur Kurzinfo) */
  archive: Array<{ id: ID; groupName: string; endedAt: number; scores: Array<{ name: string; score: number }> }>;
  /** Wird gesetzt, wenn ein Stimmungscheck geringe Fitness/Wohlbefinden ergab – unterdrückt Trinkhinweise anonym. */
  drinkBlocked: boolean;
  startSession: (input: NewSessionInput) => Session;
  endSession: () => void;
  updateSession: (patch: Partial<Session>) => void;
  addPlayer: (name: string, extra?: Partial<Player>) => Player | null;
  upsertPlayer: (p: Player) => void;
  removePlayer: (id: ID) => void;
  renamePlayer: (id: ID, name: string) => void;
  shufflePlayers: () => void;
  movePlayer: (id: ID, dir: -1 | 1) => void;
  addScore: (playerId: ID, delta: number) => void;
  resetScores: () => void;
  setGameState: (key: string, value: unknown) => void;
  clearGameState: (key: string) => void;
  logHistory: (gameId: string, text: string) => void;
  setPaused: (p: boolean) => void;
  setPlaylist: (ids: string[]) => void;
  goToGame: (index: number) => void;
  addToPlaylist: (gameId: string) => number;
  setDrinkBlocked: (b: boolean) => void;
  /** Markiert das gerade geöffnete Spiel (Punkte + Timeline). */
  setActiveGame: (gameId: string) => void;
  addTimeline: (type: TimelineType, text: string, extra?: Partial<TimelineEvent>) => void;
  markUsed: (eventId: string) => void;
  /** Abend unterbrechen – kann später unter „Spieleabende“ fortgesetzt werden. */
  suspendSession: () => void;
  resumeSession: (id: ID) => boolean;
}

function winnerLine(s: Session, gameId: string): TimelineEvent | null {
  if (!s.scoringEnabled) return null;
  const w = gameWinners(s.gameScores?.[gameId] ?? {});
  if (!w.length) return null;
  const names = s.players.filter((p) => w.includes(p.id)).map((p) => p.name);
  if (!names.length) return null;
  return { id: uid('t_'), at: Date.now(), type: 'win', gameId, text: `🏆 ${names.join(' & ')} ${names.length > 1 ? 'gewinnen' : 'gewinnt'} ${getGame(gameId)?.name ?? gameId}` };
}

export const useSession = create<SessionState>()(
  persist(
    (set, get) => ({
      session: null,
      archive: [],
      drinkBlocked: false,
      startSession: (input) => {
        const s: Session = {
          id: uid('s_'),
          groupName: input.groupName.trim() || 'Unsere Runde',
          mode: input.mode,
          players: input.players,
          scoringEnabled: input.scoringEnabled,
          difficulty: input.difficulty,
          timeLimitMin: input.timeLimitMin,
          startedAt: Date.now(),
          playlist: input.playlist,
          currentIndex: 0,
          scores: Object.fromEntries(input.players.map((p) => [p.id, 0])),
          history: [],
          gameStates: {},
          paused: false,
          roomCode: input.roomCode,
          groupId: input.groupId,
          gameScores: {},
          played: [],
          usedEvents: [],
          timeline: [{ id: uid('t_'), at: Date.now(), type: 'start', text: `🎉 Spieleabend „${input.groupName.trim() || 'Unsere Runde'}“ gestartet mit ${input.players.length} ${input.players.length === 1 ? 'Person' : 'Personen'}` }],
        };
        set({ session: s, drinkBlocked: false });
        return s;
      },
      endSession: () => {
        const s = get().session;
        if (!s) return;
        const entry = {
          id: s.id,
          groupName: s.groupName,
          endedAt: Date.now(),
          scores: s.players
            .map((p) => ({ name: p.name, score: s.scores[p.id] ?? 0 }))
            .sort((a, b) => b.score - a.score),
        };
        // Dauerhaft als Spieleabend speichern (inkl. Gewinner des letzten Spiels)
        const tl = [...(s.timeline ?? [])];
        const lastWin = s.activeGameId ? winnerLine(s, s.activeGameId) : null;
        if (lastWin && !tl.some((t) => t.type === 'win' && t.gameId === s.activeGameId && t.text === lastWin.text)) tl.push(lastWin);
        const top = entry.scores[0];
        tl.push({ id: uid('t_'), at: Date.now(), type: 'end', text: s.scoringEnabled && top && top.score > 0 ? `🏁 Abend beendet – ${top.name} holt den Tagessieg mit ${top.score} Punkten` : '🏁 Abend beendet' });
        useEvenings.getState().save(buildEvening({ ...s, timeline: tl }));
        set({ session: null, archive: [entry, ...get().archive].slice(0, 20), drinkBlocked: false });
      },
      updateSession: (patch) => {
        const s = get().session;
        if (s) set({ session: { ...s, ...patch } });
      },
      addPlayer: (name, extra = {}) => {
        const s = get().session;
        if (!s || !name.trim() || s.players.length >= MAX_PLAYERS) return null;
        const p = makePlayer(name, s.players.length, extra);
        set({ session: { ...s, players: [...s.players, p], scores: { ...s.scores, [p.id]: 0 } } });
        return p;
      },
      upsertPlayer: (p) => {
        const s = get().session;
        if (!s) return;
        const exists = s.players.some((x) => x.id === p.id);
        const players = exists ? s.players.map((x) => (x.id === p.id ? { ...x, ...p } : x)) : [...s.players, p];
        set({ session: { ...s, players, scores: { [p.id]: 0, ...s.scores } } });
      },
      removePlayer: (id) => {
        const s = get().session;
        if (!s) return;
        const scores = { ...s.scores };
        delete scores[id];
        set({ session: { ...s, players: s.players.filter((p) => p.id !== id), scores } });
      },
      renamePlayer: (id, name) => {
        const s = get().session;
        if (!s || !name.trim()) return;
        set({ session: { ...s, players: s.players.map((p) => (p.id === id ? { ...p, name: name.trim() } : p)) } });
      },
      shufflePlayers: () => {
        const s = get().session;
        if (s) set({ session: { ...s, players: shuffle(s.players) } });
      },
      movePlayer: (id, dir) => {
        const s = get().session;
        if (!s) return;
        const i = s.players.findIndex((p) => p.id === id);
        const j = i + dir;
        if (i < 0 || j < 0 || j >= s.players.length) return;
        const players = [...s.players];
        [players[i], players[j]] = [players[j], players[i]];
        set({ session: { ...s, players } });
      },
      addScore: (playerId, delta) => {
        const s = get().session;
        if (!s || !s.scoringEnabled) return;
        const g = s.activeGameId;
        const gameScores = g ? { ...(s.gameScores ?? {}), [g]: { ...(s.gameScores?.[g] ?? {}), [playerId]: (s.gameScores?.[g]?.[playerId] ?? 0) + delta } } : s.gameScores;
        set({ session: { ...s, gameScores, scores: { ...s.scores, [playerId]: (s.scores[playerId] ?? 0) + delta } } });
      },
      resetScores: () => {
        const s = get().session;
        if (s) set({ session: { ...s, scores: Object.fromEntries(s.players.map((p) => [p.id, 0])) } });
      },
      setGameState: (key, value) => {
        const s = get().session;
        if (s) set({ session: { ...s, gameStates: { ...s.gameStates, [key]: value } } });
      },
      clearGameState: (key) => {
        const s = get().session;
        if (!s) return;
        const gs = { ...s.gameStates };
        for (const k of Object.keys(gs)) if (k === key || k.startsWith(key + ':')) delete gs[k];
        set({ session: { ...s, gameStates: gs } });
      },
      logHistory: (gameId, text) => {
        const s = get().session;
        if (!s) return;
        const entry = { id: uid('h_'), at: Date.now(), gameId, text };
        set({ session: { ...s, history: [entry, ...s.history].slice(0, 200) } });
      },
      setPaused: (paused) => get().updateSession({ paused }),
      setPlaylist: (playlist) => get().updateSession({ playlist, currentIndex: Math.min(get().session?.currentIndex ?? 0, Math.max(0, playlist.length - 1)) }),
      goToGame: (index) => get().updateSession({ currentIndex: index }),
      addToPlaylist: (gameId) => {
        const s = get().session;
        if (!s) return -1;
        const existing = s.playlist.indexOf(gameId);
        if (existing >= 0) return existing;
        const playlist = [...s.playlist, gameId];
        set({ session: { ...s, playlist } });
        return playlist.length - 1;
      },
      setDrinkBlocked: (drinkBlocked) => set({ drinkBlocked }),
      setActiveGame: (gameId) => {
        const s = get().session;
        if (!s || s.activeGameId === gameId) return;
        const tl = [...(s.timeline ?? [])];
        const prevWin = s.activeGameId ? winnerLine(s, s.activeGameId) : null;
        if (prevWin) tl.push(prevWin);
        const def = getGame(gameId);
        tl.push({ id: uid('t_'), at: Date.now(), type: 'game', gameId, text: `${def?.emoji ?? '🎲'} ${def?.name ?? gameId} gestartet` });
        const played = [...(s.played ?? [])];
        if (!played.includes(gameId)) played.push(gameId);
        set({ session: { ...s, activeGameId: gameId, played, timeline: tl.slice(-400) } });
      },
      addTimeline: (type, text, extra = {}) => {
        const s = get().session;
        if (!s) return;
        set({ session: { ...s, timeline: [...(s.timeline ?? []), { id: uid('t_'), at: Date.now(), type, text, ...extra }].slice(-400) } });
      },
      markUsed: (eventId) => {
        const s = get().session;
        if (!s) return;
        set({ session: { ...s, usedEvents: [...(s.usedEvents ?? []).filter((x) => x !== eventId), eventId].slice(-300) } });
      },
      suspendSession: () => {
        const s = get().session;
        if (!s) return;
        const tl = [...(s.timeline ?? []), { id: uid('t_'), at: Date.now(), type: 'pause' as const, text: '⏸️ Abend unterbrochen' }];
        useEvenings.getState().suspend({ ...s, timeline: tl });
        set({ session: null, drinkBlocked: false });
      },
      resumeSession: (id) => {
        if (get().session) return false;
        const s = useEvenings.getState().takeSuspended(id);
        if (!s) return false;
        const tl = [...(s.timeline ?? []), { id: uid('t_'), at: Date.now(), type: 'pause' as const, text: '▶️ Abend fortgesetzt' }];
        set({ session: { ...s, paused: false, timeline: tl } });
        return true;
      },
    }),
    { name: 'pz-session', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);

/** Persistenter Spielzustand: überlebt Seitenwechsel und Neuladen. */
export function useGameState<T>(key: string, initial: T | (() => T)): [T, (next: T | ((prev: T) => T)) => void] {
  const stored = useSession((s) => s.session?.gameStates[key]) as T | undefined;
  const initRef = useRef<{ v: T } | null>(null);
  if (stored === undefined && initRef.current === null) {
    initRef.current = { v: typeof initial === 'function' ? (initial as () => T)() : initial };
  }
  const value = stored === undefined ? (initRef.current as { v: T }).v : stored;
  const setter = (next: T | ((prev: T) => T)) => {
    const cur = (useSession.getState().session?.gameStates[key] as T | undefined) ?? value;
    const v = typeof next === 'function' ? (next as (p: T) => T)(cur) : next;
    useSession.getState().setGameState(key, v);
  };
  return [value, setter];
}
