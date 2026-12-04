import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';
import { PLAYER_COLORS } from '@/store/session';
import type { ID, Profile, ProfileSettings } from '@/types';

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  photoOptOut: false,
  noDrinkHints: false,
  hideSensitive: false,
};

export const AVATAR_EMOJIS = ['😎', '🥳', '🤩', '😜', '🦄', '🐺', '🦊', '🐼', '🐸', '🐯', '🦁', '🐙', '👽', '🤖', '👑', '🎸', '🎤', '🍕', '🌮', '🍉', '🔥', '⚡', '🌈', '💎', '🚀', '🎯', '🧠', '🍀'];

export function normalizeName(n: string): string {
  return n.trim().toLowerCase().replace(/\s+/g, ' ');
}

interface ProfilesState {
  profiles: Profile[];
  create: (name: string, extra?: Partial<Profile>) => Profile;
  /** Findet ein Profil per Name (ohne Groß/Klein) oder legt es an. */
  ensure: (name: string, extra?: Partial<Profile>) => Profile;
  update: (id: ID, patch: Partial<Omit<Profile, 'id' | 'settings'>> & { settings?: Partial<ProfileSettings> }) => void;
  remove: (id: ID) => void;
  setMe: (id: ID | null) => void;
  /** Übernimmt ein Profil eines anderen Geräts (gleiche ID) oder aktualisiert es. */
  upsertRemote: (p: { id: ID; name: string; color?: string; avatar?: string }) => Profile;
  replaceAll: (profiles: Profile[]) => void;
}

function fresh(name: string, index: number, extra: Partial<Profile> = {}): Profile {
  const now = Date.now();
  return {
    id: uid('pr_'),
    name: name.trim().slice(0, 24),
    color: PLAYER_COLORS[index % PLAYER_COLORS.length],
    createdAt: now,
    updatedAt: now,
    ...extra,
    settings: { ...DEFAULT_PROFILE_SETTINGS, ...(extra.settings ?? {}) },
  };
}

export const useProfiles = create<ProfilesState>()(
  persist(
    (set, get) => ({
      profiles: [],
      create: (name, extra) => {
        const p = fresh(name, get().profiles.length, extra);
        set({ profiles: [...get().profiles, p] });
        return p;
      },
      ensure: (name, extra) => {
        const n = normalizeName(name);
        const found = get().profiles.find((p) => normalizeName(p.name) === n);
        return found ?? get().create(name, extra);
      },
      update: (id, patch) =>
        set({
          profiles: get().profiles.map((p) =>
            p.id === id
              ? {
                  ...p,
                  ...patch,
                  name: patch.name !== undefined ? patch.name.trim().slice(0, 24) || p.name : p.name,
                  settings: { ...p.settings, ...(patch.settings ?? {}) },
                  updatedAt: Date.now(),
                }
              : p,
          ),
        }),
      remove: (id) => set({ profiles: get().profiles.filter((p) => p.id !== id) }),
      setMe: (id) => set({ profiles: get().profiles.map((p) => ({ ...p, isMe: p.id === id })) }),
      upsertRemote: (r) => {
        const existing = get().profiles.find((p) => p.id === r.id);
        if (existing) {
          const patch = { name: r.name.trim().slice(0, 24) || existing.name, avatar: r.avatar ?? existing.avatar, color: r.color ?? existing.color };
          if (patch.name !== existing.name || patch.avatar !== existing.avatar || patch.color !== existing.color) get().update(r.id, patch);
          return { ...existing, ...patch };
        }
        const p: Profile = { ...fresh(r.name, get().profiles.length), id: r.id, avatar: r.avatar, fromRemote: true, ...(r.color ? { color: r.color } : {}) };
        set({ profiles: [...get().profiles, p] });
        return p;
      },
      replaceAll: (profiles) => set({ profiles }),
    }),
    { name: 'pz-profiles', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);

export function getProfile(id: ID | undefined): Profile | undefined {
  return id ? useProfiles.getState().profiles.find((p) => p.id === id) : undefined;
}

export function myProfile(): Profile | undefined {
  return useProfiles.getState().profiles.find((p) => p.isMe);
}
