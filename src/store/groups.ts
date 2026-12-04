import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';
import { sha256 } from '@/lib/hash';
import type { Group, ID } from '@/types';

interface GroupsState {
  groups: Group[];
  /** In dieser Browser-Sitzung entsperrte Gruppen (nicht gespeichert) */
  unlocked: ID[];
  create: (name: string) => Group;
  /** Gruppen sind nur Ordner für Erinnerungen – gleiche Namen werden zusammengeführt. */
  ensure: (name: string) => Group;
  rename: (id: ID, name: string) => void;
  remove: (id: ID) => void;
  setPin: (id: ID, pin: string | null) => Promise<void>;
  unlock: (id: ID, pin: string) => Promise<boolean>;
  lock: (id: ID) => void;
  replaceAll: (groups: Group[]) => void;
}

export const useGroups = create<GroupsState>()(
  persist(
    (set, get) => ({
      groups: [],
      unlocked: [],
      create: (name) => {
        const g: Group = { id: uid('g_'), name: name.trim().slice(0, 40) || 'Unsere Runde', createdAt: Date.now() };
        set({ groups: [...get().groups, g] });
        return g;
      },
      ensure: (name) => {
        const n = name.trim().toLowerCase();
        return get().groups.find((g) => g.name.trim().toLowerCase() === n) ?? get().create(name);
      },
      rename: (id, name) => set({ groups: get().groups.map((g) => (g.id === id && name.trim() ? { ...g, name: name.trim().slice(0, 40) } : g)) }),
      remove: (id) => set({ groups: get().groups.filter((g) => g.id !== id) }),
      setPin: async (id, pin) => {
        const pinHash = pin ? await sha256('pin:' + id + ':' + pin) : undefined;
        set({ groups: get().groups.map((g) => (g.id === id ? { ...g, pinHash } : g)), unlocked: pin ? [...get().unlocked.filter((x) => x !== id), id] : get().unlocked });
      },
      unlock: async (id, pin) => {
        const g = get().groups.find((x) => x.id === id);
        if (!g?.pinHash) return true;
        const ok = (await sha256('pin:' + id + ':' + pin)) === g.pinHash;
        if (ok) set({ unlocked: [...get().unlocked, id] });
        return ok;
      },
      lock: (id) => set({ unlocked: get().unlocked.filter((x) => x !== id) }),
      replaceAll: (groups) => set({ groups }),
    }),
    {
      name: 'pz-groups',
      storage: createJSONStorage(() => safeStorage),
      version: 1,
      // Entsperrungen nie dauerhaft speichern
      partialize: (s) => ({ groups: s.groups }) as unknown as GroupsState,
    },
  ),
);

export function isGroupLocked(groupId: ID | undefined): boolean {
  if (!groupId) return false;
  const st = useGroups.getState();
  const g = st.groups.find((x) => x.id === groupId);
  return !!g?.pinHash && !st.unlocked.includes(groupId);
}
