import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { safeStorage } from '@/lib/storage';
import { uid } from '@/lib/id';
import { randomSecret, sha256 } from '@/lib/hash';
import { PLAYER_COLORS } from '@/lib/colors';
import type { ID, Profile, ProfileSettings } from '@/types';

export const DEFAULT_PROFILE_SETTINGS: ProfileSettings = {
  photoOptOut: false,
  noDrinkHints: false,
  hideSensitive: false,
};

export const AVATAR_EMOJIS = ['😎', '🥳', '🤩', '😜', '🦄', '🐺', '🦊', '🐼', '🐸', '🐯', '🦁', '🐙', '👽', '🤖', '👑', '🎸', '🎤', '🍕', '🌮', '🍉', '🔥', '⚡', '🌈', '💎', '🚀', '🎯', '🧠', '🍀'];

/** Daten, die ein Gerät beim Beitritt über sein Profil preisgibt (verschlüsselt an den Gastgeber). */
export interface ProfileCard {
  id: ID;
  name: string;
  color: string;
  avatar?: string;
}

export type RemoteLinkResult = { ok: true; profile: Profile } | { ok: false; reason: string };

interface ProfilesState {
  profiles: Profile[];
  /** Legt ein neues Profil mit eigenem Identitätsschlüssel an (gleiche Namen sind erlaubt). */
  create: (name: string, extra?: Partial<Profile>) => Profile;
  update: (id: ID, patch: Partial<Omit<Profile, 'id' | 'settings' | 'secret' | 'secretHash'>> & { settings?: Partial<ProfileSettings> }) => void;
  remove: (id: ID) => void;
  setMe: (id: ID | null) => void;
  /** Mehrgeräte: verknüpft ein Profil eines anderen Geräts – nur mit passendem Schlüssel. */
  linkRemote: (card: ProfileCard, secret: string) => Promise<RemoteLinkResult>;
  /** Stellt ein Profil per Wiederherstellungscode auf diesem Gerät her. */
  restore: (code: string) => Profile | null;
  replaceAll: (profiles: Profile[]) => void;
}

function fresh(name: string, index: number, extra: Partial<Profile> = {}): Profile {
  const now = Date.now();
  return {
    id: uid('pr_'),
    name: name.trim().slice(0, 24) || 'Spieler',
    color: PLAYER_COLORS[index % PLAYER_COLORS.length],
    createdAt: now,
    updatedAt: now,
    secret: randomSecret(),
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
      linkRemote: async (card, secret) => {
        if (!/^pr_[A-Za-z0-9_-]{4,40}$/.test(card.id) || !secret || secret.length < 16) return { ok: false, reason: 'Ungültige Profildaten.' };
        const hash = await sha256(card.id + ':' + secret);
        const existing = get().profiles.find((p) => p.id === card.id);
        const name = card.name.trim().slice(0, 24) || 'Gast';
        const avatar = sanitizeAvatar(card.avatar);
        if (existing) {
          // Eigenes Profil dieses Geräts oder bekanntes fremdes Profil: Schlüssel muss passen
          const ownHash = existing.secret ? await sha256(existing.id + ':' + existing.secret) : null;
          if ((existing.secretHash ?? ownHash) !== hash) return { ok: false, reason: 'Profil-Schlüssel passt nicht – als neuer Gast beigetreten.' };
          get().update(existing.id, { name, avatar: avatar ?? existing.avatar, color: card.color || existing.color });
          return { ok: true, profile: get().profiles.find((p) => p.id === card.id)! };
        }
        const p: Profile = { ...fresh(name, get().profiles.length), id: card.id, secret: undefined, secretHash: hash, avatar, color: card.color || PLAYER_COLORS[0], fromRemote: true };
        set({ profiles: [...get().profiles, p] });
        return { ok: true, profile: p };
      },
      restore: (code) => {
        const data = decodeRecovery(code);
        if (!data) return null;
        const existing = get().profiles.find((p) => p.id === data.id);
        if (existing) {
          set({ profiles: get().profiles.map((p) => (p.id === data.id ? { ...p, secret: data.secret, secretHash: undefined, fromRemote: false } : p)) });
          return get().profiles.find((p) => p.id === data.id)!;
        }
        const p: Profile = { ...fresh(data.name, get().profiles.length), id: data.id, secret: data.secret };
        set({ profiles: [...get().profiles, p] });
        return p;
      },
      replaceAll: (profiles) => set({ profiles }),
    }),
    { name: 'pz-profiles', storage: createJSONStorage(() => safeStorage), version: 1 },
  ),
);

/** Nur Emojis (kurz) oder kleine JPEG/PNG-Bilder als Avatar zulassen. */
export function sanitizeAvatar(a: string | undefined): string | undefined {
  if (!a) return undefined;
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(a) && a.length < 40000) return a;
  if (!a.startsWith('data:') && [...a].length <= 4) return a;
  return undefined;
}

export function getProfile(id: ID | undefined): Profile | undefined {
  return id ? useProfiles.getState().profiles.find((p) => p.id === id) : undefined;
}

export function myProfile(): Profile | undefined {
  return useProfiles.getState().profiles.find((p) => p.isMe);
}

/** Profile, deren Schlüssel auf diesem Gerät liegt (also hier „gehören“). */
export function ownProfiles(list: Profile[]): Profile[] {
  return list.filter((p) => !!p.secret);
}

export function toCard(p: Profile): ProfileCard {
  return { id: p.id, name: p.name, color: p.color, avatar: p.avatar };
}

// ---------- Wiederherstellungscode ----------
// Format: PT1.<base64url(JSON{ i, s, n })> – enthält den geheimen Schlüssel, daher wie ein Passwort behandeln.

export function recoveryCode(p: Profile): string | null {
  if (!p.secret) return null;
  const json = JSON.stringify({ i: p.id, s: p.secret, n: p.name });
  const b64 = btoa(unescape(encodeURIComponent(json))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return 'PT1.' + b64;
}

export function decodeRecovery(code: string): { id: string; secret: string; name: string } | null {
  try {
    const raw = code.trim().replace(/\s+/g, '');
    if (!raw.startsWith('PT1.')) return null;
    let b64 = raw.slice(4).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const o = JSON.parse(decodeURIComponent(escape(atob(b64)))) as { i?: string; s?: string; n?: string };
    if (!o.i || !o.s || !/^pr_[A-Za-z0-9_-]{4,40}$/.test(o.i) || o.s.length < 16) return null;
    return { id: o.i, secret: o.s, name: (o.n ?? 'Spieler').slice(0, 24) };
  } catch {
    return null;
  }
}

/** Unterscheidet gleichnamige Profile (z. B. „Max · 🦊 seit 03/25“). */
export function profileLabel(p: Profile, all: Profile[]): string {
  const same = all.filter((x) => x.name.trim().toLowerCase() === p.name.trim().toLowerCase());
  if (same.length < 2) return p.name;
  // Gleiche Namen: Emoji + kurzes, eindeutiges Kennzeichen aus der Profil-ID
  const emoji = p.avatar && !p.avatar.startsWith('data:') ? ` ${p.avatar}` : '';
  return `${p.name}${emoji} · #${p.id.slice(-4).toUpperCase()}`;
}
