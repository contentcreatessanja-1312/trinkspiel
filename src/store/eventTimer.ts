import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';

/** Zeitpunkte der letzten Foto-Challenge/Überraschung – verhindert ständige Unterbrechungen. */
interface EventTimerState {
  sessionId: string | null;
  lastPhotoAt: number;
  lastSurpriseAt: number;
  snoozedUntil: number;
  reset: (sessionId: string, at: number) => void;
  mark: (kind: 'foto' | 'surprise') => void;
  snooze: (minutes: number) => void;
}

export const useEventTimer = create<EventTimerState>()(
  persist(
    (set) => ({
      sessionId: null,
      lastPhotoAt: 0,
      lastSurpriseAt: 0,
      snoozedUntil: 0,
      reset: (sessionId, at) => set({ sessionId, lastPhotoAt: at, lastSurpriseAt: at, snoozedUntil: 0 }),
      mark: (kind) => set(kind === 'foto' ? { lastPhotoAt: Date.now() } : { lastSurpriseAt: Date.now() }),
      snooze: (minutes) => set({ snoozedUntil: Date.now() + minutes * 60000 }),
    }),
    { name: 'pz-event-timer', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);
