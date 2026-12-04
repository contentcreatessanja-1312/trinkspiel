import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import type { Evening, ID, Session } from '@/types';

interface EveningsState {
  evenings: Evening[];
  /** Unterbrochene Spieleabende, die später fortgesetzt werden können */
  suspended: Session[];
  /** Speichert oder aktualisiert einen Abend (gleiche ID → ersetzt, nie doppelt). */
  save: (e: Evening) => void;
  remove: (id: ID) => void;
  suspend: (s: Session) => void;
  takeSuspended: (id: ID) => Session | null;
  removeSuspended: (id: ID) => void;
  replaceAll: (evenings: Evening[], suspended?: Session[]) => void;
}

export const useEvenings = create<EveningsState>()(
  persist(
    (set, get) => ({
      evenings: [],
      suspended: [],
      save: (e) => {
        const rest = get().evenings.filter((x) => x.id !== e.id);
        set({ evenings: [e, ...rest].sort((a, b) => b.startedAt - a.startedAt) });
      },
      remove: (id) => set({ evenings: get().evenings.filter((e) => e.id !== id) }),
      suspend: (s) => set({ suspended: [{ ...s, paused: true }, ...get().suspended.filter((x) => x.id !== s.id)] }),
      takeSuspended: (id) => {
        const s = get().suspended.find((x) => x.id === id) ?? null;
        if (s) set({ suspended: get().suspended.filter((x) => x.id !== id) });
        return s;
      },
      removeSuspended: (id) => set({ suspended: get().suspended.filter((x) => x.id !== id) }),
      replaceAll: (evenings, suspended) => set({ evenings, ...(suspended ? { suspended } : {}) }),
    }),
    { name: 'pz-evenings', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);
