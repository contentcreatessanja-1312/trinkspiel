import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';

/** Schlüssel für eigene Inhalte, die Spiele mit dem Standardpool zusammenführen. */
export const CUSTOM_KEYS = {
  wwe: 'Wer würde eher? – Fragen',
  nhie: 'Ich hab noch nie – Aussagen',
  truth: 'Wahrheit – Fragen',
  dare: 'Pflicht – Aufgaben',
  slf: 'Stadt, Land, Fluss – Kategorien',
  charades: 'Pantomime/Erklären – Begriffe',
  imposter: 'Imposter – Geheimwörter',
  chaos: 'Party-Chaos – Ereignisse',
  photo: 'Foto-Challenges (eigene)',
  surprise: 'Überraschungen – Gruppenaufgaben',
} as const;
export type CustomKey = keyof typeof CUSTOM_KEYS;

export interface CustomVillageGame {
  id: string;
  name: string;
  description: string;
  rules: string;
  prompts: string[];
  turnSec: number;
  scoring: boolean;
  createdAt: number;
}

interface CustomState {
  items: Record<CustomKey, string[]>;
  village: CustomVillageGame[];
  add: (key: CustomKey, text: string) => boolean;
  remove: (key: CustomKey, text: string) => void;
  saveVillage: (g: Omit<CustomVillageGame, 'id' | 'createdAt'> & { id?: string }) => string;
  removeVillage: (id: string) => void;
}

const empty = Object.fromEntries(Object.keys(CUSTOM_KEYS).map((k) => [k, []])) as unknown as Record<CustomKey, string[]>;

export const useCustom = create<CustomState>()(
  persist(
    (set, get) => ({
      items: empty,
      village: [],
      add: (key, text) => {
        const t = text.trim();
        if (!t) return false;
        const list = get().items[key] ?? [];
        if (list.some((x) => x.toLowerCase() === t.toLowerCase())) return false;
        set({ items: { ...get().items, [key]: [...list, t] } });
        return true;
      },
      remove: (key, text) => set({ items: { ...get().items, [key]: (get().items[key] ?? []).filter((x) => x !== text) } }),
      saveVillage: (g) => {
        const id = g.id ?? uid('v_');
        const existing = get().village.find((v) => v.id === id);
        const next: CustomVillageGame = { ...g, id, createdAt: existing?.createdAt ?? Date.now() };
        set({ village: existing ? get().village.map((v) => (v.id === id ? next : v)) : [...get().village, next] });
        return id;
      },
      removeVillage: (id) => set({ village: get().village.filter((v) => v.id !== id) }),
    }),
    {
      name: 'pz-custom',
      storage: createJSONStorage(() => safeStorage),
      version: 1,
      merge: (persisted, current) => {
        const p = persisted as Partial<CustomState>;
        return { ...current, ...p, items: { ...empty, ...(p?.items ?? {}) } };
      },
    },
  ),
);
