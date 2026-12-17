import type { Settings } from '@/types';
import { validateRecord, validateSettings, type SaveRecord } from './save';

const DB_NAME = 'nexus-the-last-protocol';
const DB_VERSION = 1;
const SAVES = 'saves';
const SETTINGS = 'settings';
export const AUTOSAVE_ID = 'autosave';
export const BACKUP_ID = 'autosave_prev';

let dbPromise: Promise<IDBDatabase> | null = null;

export function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  const p = new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(SAVES)) db.createObjectStore(SAVES, { keyPath: 'id' });
      if (!db.objectStoreNames.contains(SETTINGS)) db.createObjectStore(SETTINGS, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  dbPromise = p;
  p.catch(() => {
    if (dbPromise === p) dbPromise = null;
  });
  return p;
}

/** Test helper: forget the cached connection. */
export function _resetDbCache() {
  dbPromise = null;
}

function reqToPromise<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

/** Write autosave; the previous good save is rotated to a backup slot first. */
export async function writeSave(record: SaveRecord): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SAVES, 'readwrite');
    const store = tx.objectStore(SAVES);
    const getReq = store.get(AUTOSAVE_ID);
    getReq.onsuccess = () => {
      const prev = getReq.result as unknown;
      if (prev && validateRecord(prev)) store.put({ ...(prev as SaveRecord), id: BACKUP_ID });
      store.put(record);
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export type LoadStatus = 'none' | 'ok' | 'recovered' | 'corrupt';
export interface LoadResult {
  status: LoadStatus;
  record: SaveRecord | null;
}

/** Load autosave; fall back to the previous good save if the latest is corrupted. */
export async function readSave(): Promise<LoadResult> {
  const db = await openDb();
  const tx = db.transaction(SAVES, 'readonly');
  const store = tx.objectStore(SAVES);
  const [main, backup] = await Promise.all([
    reqToPromise(store.get(AUTOSAVE_ID)),
    reqToPromise(store.get(BACKUP_ID)),
  ]);
  if (!main && !backup) return { status: 'none', record: null };
  const good = main ? validateRecord(main) : null;
  if (good) return { status: 'ok', record: good };
  const fallback = backup ? validateRecord(backup) : null;
  if (fallback) return { status: 'recovered', record: fallback };
  return { status: 'corrupt', record: null };
}

export async function hasSave(): Promise<boolean> {
  try {
    const r = await readSave();
    return r.status === 'ok' || r.status === 'recovered';
  } catch {
    return false;
  }
}

export async function deleteSaves(): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SAVES, 'readwrite');
    tx.objectStore(SAVES).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function writeSettings(settings: Settings): Promise<void> {
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(SETTINGS, 'readwrite');
    tx.objectStore(SETTINGS).put({ id: 'settings', ...settings });
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function readSettings(): Promise<Settings> {
  const db = await openDb();
  const raw = await reqToPromise(db.transaction(SETTINGS, 'readonly').objectStore(SETTINGS).get('settings'));
  return validateSettings(raw);
}
