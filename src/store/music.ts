import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';
import type { ID, MusicStatus, MusicWish } from '@/types';

export const MUSIC_STATUS_LABEL: Record<MusicStatus, string> = {
  neu: 'Neu',
  vorgeschlagen: 'Vorgeschlagen',
  spielt: 'Wird gespielt',
  gespielt: 'Bereits gespielt',
  uebersprungen: 'Übersprungen',
};

export function normalizeSong(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\(.*?\)|\[.*?\]/g, '')
    .replace(/feat\..*$/, '')
    .replace(/[^a-z0-9ß]+/g, ' ')
    .trim();
}

export function isDuplicate(list: MusicWish[], title: string, artist: string): MusicWish | undefined {
  const t = normalizeSong(title);
  const a = normalizeSong(artist);
  return list.find(
    (w) => normalizeSong(w.title) === t && normalizeSong(w.artist) === a && w.status !== 'gespielt' && w.status !== 'uebersprungen',
  );
}

export function isValidLink(link: string): boolean {
  try {
    const u = new URL(link);
    return u.protocol === 'https:' || u.protocol === 'http:';
  } catch {
    return false;
  }
}

export interface NewWish {
  title: string;
  artist: string;
  message?: string;
  link?: string;
  by: string;
  byId?: ID;
}

export type AddResult = { ok: true; wish: MusicWish } | { ok: false; error: string; existing?: MusicWish };

interface MusicState {
  /** Wünsche je Spielrunde (Schlüssel: Session-ID oder 'frei' ohne Runde) */
  bySession: Record<string, MusicWish[]>;
  add: (sessionKey: string, w: NewWish) => AddResult;
  toggleLike: (sessionKey: string, wishId: ID, voterId: ID) => void;
  setStatus: (sessionKey: string, wishId: ID, status: MusicStatus) => void;
  remove: (sessionKey: string, wishId: ID) => void;
  replaceAll: (sessionKey: string, list: MusicWish[]) => void;
}

export function validateWish(list: MusicWish[], w: NewWish): AddResult | null {
  if (!w.title.trim()) return { ok: false, error: 'Bitte gib einen Songtitel ein.' };
  if (!w.artist.trim()) return { ok: false, error: 'Bitte gib einen Interpreten ein.' };
  if (w.title.length > 120 || w.artist.length > 120) return { ok: false, error: 'Titel oder Interpret ist zu lang.' };
  if (w.link && !isValidLink(w.link)) return { ok: false, error: 'Der Link muss mit https:// oder http:// beginnen.' };
  const dup = isDuplicate(list, w.title, w.artist);
  if (dup) return { ok: false, error: 'Dieses Lied steht schon auf der Liste – markiere es stattdessen mit „Gefällt mir“!', existing: dup };
  return null;
}

export function buildWish(w: NewWish): MusicWish {
  return {
    id: uid('m_'),
    title: w.title.trim(),
    artist: w.artist.trim(),
    message: w.message?.trim() || undefined,
    link: w.link?.trim() || undefined,
    by: w.by.trim() || 'Gast',
    byId: w.byId,
    at: Date.now(),
    likes: w.byId ? [w.byId] : [],
    status: 'neu',
  };
}

export const useMusic = create<MusicState>()(
  persist(
    (set, get) => ({
      bySession: {},
      add: (key, w) => {
        const list = get().bySession[key] ?? [];
        const err = validateWish(list, w);
        if (err) return err;
        const wish = buildWish(w);
        set({ bySession: { ...get().bySession, [key]: [...list, wish] } });
        return { ok: true, wish };
      },
      toggleLike: (key, wishId, voterId) => {
        const list = get().bySession[key] ?? [];
        set({
          bySession: {
            ...get().bySession,
            [key]: list.map((w) =>
              w.id !== wishId ? w : { ...w, likes: w.likes.includes(voterId) ? w.likes.filter((x) => x !== voterId) : [...w.likes, voterId] },
            ),
          },
        });
      },
      setStatus: (key, wishId, status) => {
        const list = get().bySession[key] ?? [];
        set({
          bySession: {
            ...get().bySession,
            [key]: list.map((w) => {
              if (w.id === wishId) return { ...w, status };
              // Nur ein Song kann gleichzeitig "Wird gespielt" sein
              if (status === 'spielt' && w.status === 'spielt') return { ...w, status: 'gespielt' as MusicStatus };
              return w;
            }),
          },
        });
      },
      remove: (key, wishId) =>
        set({ bySession: { ...get().bySession, [key]: (get().bySession[key] ?? []).filter((w) => w.id !== wishId) } }),
      replaceAll: (key, list) => set({ bySession: { ...get().bySession, [key]: list } }),
    }),
    { name: 'pz-music', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);
