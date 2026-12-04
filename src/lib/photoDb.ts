/**
 * Fotos liegen in IndexedDB (dauerhaft, deutlich größer als localStorage).
 * Store "photos": { id, blob, thumb } – Metadaten zusätzlich im Store "meta".
 */
import type { PhotoMeta } from '@/types';

const DB_NAME = 'partytime';
const VERSION = 1;

export interface PhotoRecord {
  id: string;
  blob: Blob;
  thumb: Blob;
}

let dbPromise: Promise<IDBDatabase> | null = null;

export function idbAvailable(): boolean {
  return typeof indexedDB !== 'undefined';
}

function open(): Promise<IDBDatabase> {
  if (!idbAvailable()) return Promise.reject(new Error('Dieser Browser kann keine Fotos speichern (IndexedDB fehlt, evtl. privater Modus).'));
  if (!dbPromise) {
    dbPromise = new Promise((resolve, reject) => {
      const req = indexedDB.open(DB_NAME, VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains('photos')) db.createObjectStore('photos', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'id' });
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => {
        dbPromise = null;
        reject(req.error ?? new Error('Fotospeicher konnte nicht geöffnet werden.'));
      };
    });
  }
  return dbPromise;
}

function tx<T>(stores: string[], mode: IDBTransactionMode, fn: (t: IDBTransaction) => IDBRequest<T> | void): Promise<T | undefined> {
  return open().then(
    (db) =>
      new Promise<T | undefined>((resolve, reject) => {
        const t = db.transaction(stores, mode);
        const r = fn(t);
        t.oncomplete = () => resolve(r ? (r.result as T) : undefined);
        t.onerror = () => reject(t.error ?? new Error('Speicherfehler'));
        t.onabort = () => reject(t.error ?? new Error('Speichern abgebrochen (Speicher voll?)'));
      }),
  );
}

export async function putPhoto(meta: PhotoMeta, rec: PhotoRecord): Promise<void> {
  await tx(['photos', 'meta'], 'readwrite', (t) => {
    t.objectStore('photos').put(rec);
    t.objectStore('meta').put(meta);
  });
}

export async function putMeta(meta: PhotoMeta): Promise<void> {
  await tx(['meta'], 'readwrite', (t) => {
    t.objectStore('meta').put(meta);
  });
}

export async function getPhoto(id: string): Promise<PhotoRecord | undefined> {
  return tx<PhotoRecord>(['photos'], 'readonly', (t) => t.objectStore('photos').get(id));
}

export async function allMeta(): Promise<PhotoMeta[]> {
  return (await tx<PhotoMeta[]>(['meta'], 'readonly', (t) => t.objectStore('meta').getAll())) ?? [];
}

export async function deletePhotos(ids: string[]): Promise<void> {
  if (!ids.length) return;
  await tx(['photos', 'meta'], 'readwrite', (t) => {
    for (const id of ids) {
      t.objectStore('photos').delete(id);
      t.objectStore('meta').delete(id);
    }
  });
}

export async function clearAllPhotos(): Promise<void> {
  await tx(['photos', 'meta'], 'readwrite', (t) => {
    t.objectStore('photos').clear();
    t.objectStore('meta').clear();
  });
}

/** Bittet den Browser, die Daten nicht bei Speicherknappheit zu löschen. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}
