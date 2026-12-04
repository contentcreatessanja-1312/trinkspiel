import { create } from 'zustand';
import { uid } from '@/lib/id';
import { compressImage } from '@/lib/image';
import { allMeta, deletePhotos, getPhoto, putMeta, putPhoto, requestPersistence } from '@/lib/photoDb';
import type { ID, PhotoChallengeKind, PhotoMeta } from '@/types';

export interface NewPhoto {
  file: Blob;
  eveningId?: ID;
  eveningName?: string;
  groupId?: ID;
  challenge?: { title: string; text: string; kind: PhotoChallengeKind };
  profileIds: ID[];
  names: string[];
  by?: string;
  consent: boolean;
  takenAt?: number;
  /** Bereits fertig verkleinert (z. B. beim Import) */
  precompressed?: boolean;
}

interface PhotosState {
  metas: PhotoMeta[];
  loaded: boolean;
  error: string | null;
  load: () => Promise<void>;
  add: (p: NewPhoto) => Promise<PhotoMeta>;
  update: (id: ID, patch: Partial<Pick<PhotoMeta, 'profileIds' | 'names'>>) => Promise<void>;
  remove: (ids: ID[]) => Promise<void>;
  /** Entfernt eine Person aus allen Foto-Zuordnungen (z. B. beim Löschen eines Profils). */
  unlinkProfile: (profileId: ID) => Promise<void>;
}

const urlCache = new Map<string, string>();

export async function photoUrl(id: ID, kind: 'thumb' | 'full'): Promise<string | null> {
  const key = id + ':' + kind;
  const cached = urlCache.get(key);
  if (cached) return cached;
  const rec = await getPhoto(id);
  if (!rec) return null;
  const url = URL.createObjectURL(kind === 'thumb' ? rec.thumb : rec.blob);
  urlCache.set(key, url);
  return url;
}

function dropUrls(id: ID) {
  for (const k of ['thumb', 'full']) {
    const u = urlCache.get(id + ':' + k);
    if (u) URL.revokeObjectURL(u);
    urlCache.delete(id + ':' + k);
  }
}

export const usePhotos = create<PhotosState>()((set, get) => ({
  metas: [],
  loaded: false,
  error: null,
  load: async () => {
    try {
      const metas = await allMeta();
      set({ metas: metas.sort((a, b) => a.takenAt - b.takenAt), loaded: true, error: null });
    } catch (e) {
      set({ loaded: true, error: e instanceof Error ? e.message : 'Fotos konnten nicht geladen werden.' });
    }
  },
  add: async (p) => {
    const full = p.precompressed ? { blob: p.file, width: 0, height: 0 } : await compressImage(p.file, 1600, 0.85);
    const thumb = await compressImage(full.blob, 420, 0.75);
    const meta: PhotoMeta = {
      id: uid('ph_'),
      takenAt: p.takenAt ?? Date.now(),
      eveningId: p.eveningId,
      eveningName: p.eveningName,
      groupId: p.groupId,
      challenge: p.challenge,
      profileIds: p.profileIds,
      names: p.names,
      by: p.by,
      consent: p.consent,
      width: full.width || thumb.width,
      height: full.height || thumb.height,
      bytes: full.blob.size,
    };
    await putPhoto(meta, { id: meta.id, blob: full.blob, thumb: thumb.blob });
    void requestPersistence();
    set({ metas: [...get().metas, meta].sort((a, b) => a.takenAt - b.takenAt) });
    return meta;
  },
  update: async (id, patch) => {
    const m = get().metas.find((x) => x.id === id);
    if (!m) return;
    const next = { ...m, ...patch };
    await putMeta(next);
    set({ metas: get().metas.map((x) => (x.id === id ? next : x)) });
  },
  remove: async (ids) => {
    await deletePhotos(ids);
    ids.forEach(dropUrls);
    set({ metas: get().metas.filter((m) => !ids.includes(m.id)) });
  },
  unlinkProfile: async (profileId) => {
    for (const m of get().metas.filter((x) => x.profileIds.includes(profileId))) {
      // Name bleibt als Bildunterschrift erhalten, nur die Verknüpfung zum Profil wird entfernt
      await get().update(m.id, { profileIds: m.profileIds.filter((x) => x !== profileId) });
    }
  },
}));
