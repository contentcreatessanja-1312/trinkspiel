import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';
import type { MoodCheck, MoodValues } from '@/types';

export interface MoodSummary {
  count: number;
  avgWellbeing: number;
  avgComfort: number;
  avgEnergy: number;
  lowWellbeing: number;
  lowComfort: number;
  lowEnergy: number;
  /** Mind. eine Person fühlt sich nicht wohl oder nicht mehr fit → keine Trinkhinweise */
  anyConcern: boolean;
  /** Mehrere Personen sind unzufrieden → Gruppenhinweis */
  groupConcern: boolean;
}

export const LOW = 4;

export function summarize(answers: MoodValues[]): MoodSummary {
  const n = answers.length;
  const avg = (k: keyof MoodValues) => (n ? answers.reduce((s, a) => s + a[k], 0) / n : 0);
  const low = (k: keyof MoodValues) => answers.filter((a) => a[k] <= LOW).length;
  const lowW = low('wellbeing');
  const lowC = low('comfort');
  const lowE = low('energy');
  const unhappy = answers.filter((a) => a.wellbeing <= LOW || a.comfort <= LOW).length;
  return {
    count: n,
    avgWellbeing: avg('wellbeing'),
    avgComfort: avg('comfort'),
    avgEnergy: avg('energy'),
    lowWellbeing: lowW,
    lowComfort: lowC,
    lowEnergy: lowE,
    anyConcern: lowW + lowE > 0,
    groupConcern: unhappy >= 2 || (n >= 3 && avg('comfort') <= 5),
  };
}

interface MoodState {
  checks: MoodCheck[];
  lastPromptAt: number;
  snoozedUntil: number;
  openCheck: () => MoodCheck;
  submit: (checkId: string, v: MoodValues) => void;
  close: (checkId: string) => void;
  setLastPrompt: (t: number) => void;
  snooze: (minutes: number) => void;
  clear: () => void;
}

export const useMood = create<MoodState>()(
  persist(
    (set, get) => ({
      checks: [],
      lastPromptAt: Date.now(),
      snoozedUntil: 0,
      openCheck: () => {
        const open = get().checks.find((c) => !c.closed);
        if (open) return open;
        const c: MoodCheck = { id: uid('mc_'), at: Date.now(), answers: [], closed: false };
        set({ checks: [c, ...get().checks].slice(0, 30), lastPromptAt: Date.now() });
        return c;
      },
      submit: (checkId, v) =>
        set({ checks: get().checks.map((c) => (c.id === checkId ? { ...c, answers: [...c.answers, v] } : c)) }),
      close: (checkId) => set({ checks: get().checks.map((c) => (c.id === checkId ? { ...c, closed: true } : c)) }),
      setLastPrompt: (t) => set({ lastPromptAt: t }),
      snooze: (m) => set({ snoozedUntil: Date.now() + m * 60000, lastPromptAt: Date.now() }),
      clear: () => set({ checks: [], lastPromptAt: Date.now() }),
    }),
    { name: 'pz-mood', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);
