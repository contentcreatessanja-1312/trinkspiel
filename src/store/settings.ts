import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';

export type DrinkMode = 'aus' | 'alkoholfrei' | 'optional';
export type Theme = 'dark' | 'darker' | 'light';
/** handy = Antworten in der App (ohne Papier), laut = mündlich, Handzeichen oder Papier */
export type AnswerMode = 'handy' | 'laut';

export interface SettingsState {
  theme: Theme;
  language: 'de';
  sound: boolean;
  gameSounds: boolean;
  haptics: boolean;
  animations: boolean;
  countdownSec: number;
  defaultTurnSec: number;
  defaultPlayers: number;
  scoringDefault: boolean;
  moodChecks: boolean;
  moodIntervalMin: number;
  musicNotifications: boolean;
  drinkMode: DrinkMode;
  hideSensitive: boolean;
  answerMode: AnswerMode;
  /** Zufällige Foto-Aufgaben während eines Abends */
  photoChallenges: boolean;
  photoIntervalMin: number;
  /** Überraschungsmodus (optional) */
  surpriseMode: boolean;
  surpriseIntervalMin: number;
  set: (patch: Partial<Omit<SettingsState, 'set' | 'reset'>>) => void;
  reset: () => void;
}

const defaults = {
  theme: 'dark' as Theme,
  language: 'de' as const,
  sound: true,
  gameSounds: true,
  haptics: true,
  animations: true,
  countdownSec: 3,
  defaultTurnSec: 60,
  defaultPlayers: 6,
  scoringDefault: true,
  moodChecks: true,
  moodIntervalMin: 45,
  musicNotifications: true,
  drinkMode: 'aus' as DrinkMode,
  hideSensitive: false,
  answerMode: 'handy' as AnswerMode,
  photoChallenges: true,
  photoIntervalMin: 40,
  surpriseMode: false,
  surpriseIntervalMin: 25,
};

export const useSettings = create<SettingsState>()(
  persist(
    (set) => ({
      ...defaults,
      set: (patch) => set(patch),
      reset: () => set(defaults),
    }),
    { name: 'pz-settings', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);
