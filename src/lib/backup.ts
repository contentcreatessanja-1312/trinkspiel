import { useProfiles } from '@/store/profiles';
import { useEvenings } from '@/store/evenings';
import { useGroups } from '@/store/groups';
import { useCustom } from '@/store/custom';
import { usePhotos } from '@/store/photos';
import { allMeta, getPhoto, putPhoto } from '@/lib/photoDb';
import { blobToDataUrl, dataUrlToBlob } from '@/lib/image';
import type { Evening, Group, PhotoMeta, Profile, Session } from '@/types';

export const BACKUP_VERSION = 1;

export interface BackupFile {
  app: 'PartyTime';
  version: number;
  createdAt: number;
  profiles: Profile[];
  groups: Group[];
  evenings: Evening[];
  suspended: Session[];
  custom: { items: Record<string, string[]>; village: unknown[] };
  photos: Array<{ meta: PhotoMeta; full: string; thumb: string }>;
}

export async function createBackup(includePhotos: boolean): Promise<BackupFile> {
  const photos: BackupFile['photos'] = [];
  if (includePhotos) {
    for (const meta of await allMeta()) {
      const rec = await getPhoto(meta.id);
      if (rec) photos.push({ meta, full: await blobToDataUrl(rec.blob), thumb: await blobToDataUrl(rec.thumb) });
    }
  }
  const ev = useEvenings.getState();
  const custom = useCustom.getState();
  return {
    app: 'PartyTime',
    version: BACKUP_VERSION,
    createdAt: Date.now(),
    profiles: useProfiles.getState().profiles,
    groups: useGroups.getState().groups,
    evenings: ev.evenings,
    suspended: ev.suspended,
    custom: { items: custom.items, village: custom.village },
    photos,
  };
}

export function downloadJson(data: unknown, filename: string) {
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export interface ImportReport {
  profiles: number;
  groups: number;
  evenings: number;
  photos: number;
  custom: number;
}

function mergeById<T extends { id: string }>(current: T[], incoming: T[]): { list: T[]; added: number } {
  const ids = new Set(current.map((x) => x.id));
  const fresh = incoming.filter((x) => x && typeof x.id === 'string' && !ids.has(x.id));
  return { list: [...current, ...fresh], added: fresh.length };
}

/** Führt eine Sicherung mit den vorhandenen Daten zusammen – vorhandene Einträge werden nie überschrieben oder gelöscht. */
export async function importBackup(raw: unknown): Promise<ImportReport> {
  const b = raw as Partial<BackupFile>;
  if (!b || b.app !== 'PartyTime' || typeof b.version !== 'number') throw new Error('Das ist keine PartyTime-Sicherung.');
  if (b.version > BACKUP_VERSION) throw new Error('Diese Sicherung stammt aus einer neueren App-Version.');
  const report: ImportReport = { profiles: 0, groups: 0, evenings: 0, photos: 0, custom: 0 };

  const pr = mergeById(useProfiles.getState().profiles, Array.isArray(b.profiles) ? b.profiles : []);
  // Bei der Wiederherstellung soll höchstens ein Profil „Ich“ sein
  const hasMe = useProfiles.getState().profiles.some((p) => p.isMe);
  useProfiles.getState().replaceAll(pr.list.map((p, i) => (hasMe && i >= useProfiles.getState().profiles.length ? { ...p, isMe: false } : p)));
  report.profiles = pr.added;

  const gr = mergeById(useGroups.getState().groups, Array.isArray(b.groups) ? b.groups : []);
  useGroups.getState().replaceAll(gr.list);
  report.groups = gr.added;

  const ev = useEvenings.getState();
  const em = mergeById(ev.evenings, Array.isArray(b.evenings) ? b.evenings : []);
  const sm = mergeById(ev.suspended, Array.isArray(b.suspended) ? b.suspended : []);
  ev.replaceAll(em.list.sort((x, y) => y.startedAt - x.startedAt), sm.list);
  report.evenings = em.added + sm.added;

  const c = useCustom.getState();
  for (const [k, items] of Object.entries(b.custom?.items ?? {})) {
    for (const t of Array.isArray(items) ? items : []) if (k in c.items && c.add(k as never, String(t))) report.custom++;
  }

  const existing = new Set((await allMeta()).map((m) => m.id));
  for (const ph of Array.isArray(b.photos) ? b.photos : []) {
    if (!ph?.meta?.id || existing.has(ph.meta.id)) continue;
    if (!ph.full.startsWith('data:image/') || !ph.thumb.startsWith('data:image/')) continue;
    await putPhoto(ph.meta, { id: ph.meta.id, blob: await dataUrlToBlob(ph.full), thumb: await dataUrlToBlob(ph.thumb) });
    report.photos++;
  }
  await usePhotos.getState().load();
  return report;
}
