import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it } from 'vitest';
import { createInitialFilesystem } from '@/data/filesystem';
import { newGameState, DEFAULT_KEYS } from '@/lib/progression/state';
import { buildRecord, validateRecord, validateSettings, validateState } from '@/lib/storage/save';
import { AUTOSAVE_ID, BACKUP_ID, _resetDbCache, deleteSaves, openDb, readSave, readSettings, writeSave, writeSettings } from '@/lib/storage/db';
import { VirtualFileSystem } from '@/virtual-os/filesystem/vfs';

const rec = (mut?: (s: ReturnType<typeof newGameState>) => void) => {
  const s = newGameState();
  mut?.(s);
  return buildRecord(AUTOSAVE_ID, s, createInitialFilesystem());
};

beforeEach(async () => {
  _resetDbCache();
  await deleteSaves();
});

describe('save validation', () => {
  it('accepts a good record and rejects tampered / malformed ones', () => {
    const r = rec();
    expect(validateRecord(JSON.parse(JSON.stringify(r)))).not.toBeNull();
    const tampered = JSON.parse(JSON.stringify(r));
    tampered.state.chapter = 3;
    expect(validateRecord(tampered)).toBeNull(); // checksum mismatch
    expect(validateRecord({ ...r, schema: 999 })).toBeNull();
    expect(validateRecord(null)).toBeNull();
    expect(validateRecord('garbage')).toBeNull();
    expect(validateRecord({ ...r, state: { nope: true } })).toBeNull();
  });
  it('sanitises unknown items and clamps hp', () => {
    const s = newGameState();
    const raw = JSON.parse(JSON.stringify({ ...s, inventory: ['adrian_keycard', 'bogus_item'], player: { ...s.player, hp: 5000 } }));
    const v = validateState(raw)!;
    expect(v.inventory).toEqual(['adrian_keycard']);
    expect(v.player.hp).toBe(v.player.maxHp);
  });
  it('validates settings, falling back to defaults', () => {
    expect(validateSettings(undefined).keys).toEqual(DEFAULT_KEYS);
    expect(validateSettings({ keys: { up: 'ArrowUp', down: '<script>' } }).keys.up).toBe('ArrowUp');
    expect(validateSettings({ keys: { up: 'ArrowUp', down: '<script>' } }).keys.down).toBe('KeyS');
  });
});

describe('IndexedDB persistence', () => {
  it('reports none, then round-trips a save including the filesystem', async () => {
    expect((await readSave()).status).toBe('none');
    const fs = new VirtualFileSystem(createInitialFilesystem());
    fs.writeFile('/home/analyst/mine.txt', 'kept', 'analyst');
    const s = newGameState();
    s.chapter = 1;
    s.inventory = ['adrian_keycard'];
    await writeSave(buildRecord(AUTOSAVE_ID, s, fs.snapshot()));
    const r = await readSave();
    expect(r.status).toBe('ok');
    expect(r.record!.state.chapter).toBe(1);
    const fs2 = new VirtualFileSystem(createInitialFilesystem());
    fs2.load(r.record!.vfs);
    expect(fs2.readFile('/home/analyst/mine.txt', 'analyst')).toBe('kept');
  });
  it('recovers from a corrupted autosave using the rotated backup', async () => {
    const s1 = newGameState(); s1.chapter = 1;
    const s2 = newGameState(); s2.chapter = 1; s2.inventory = ['adrian_keycard'];
    await writeSave(buildRecord(AUTOSAVE_ID, s1, createInitialFilesystem()));
    await writeSave(buildRecord(AUTOSAVE_ID, s2, createInitialFilesystem()));
    // corrupt the latest save directly in the DB
    const db = await openDb();
    await new Promise<void>((res, rej) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put({ id: AUTOSAVE_ID, schema: 1, savedAt: 1, state: 'broken', vfs: null, checksum: 'x' });
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
    const r = await readSave();
    expect(r.status).toBe('recovered');
    expect(r.record!.state.inventory).toEqual([]); // previous good save
    void BACKUP_ID;
  });
  it('reports corrupt when nothing valid remains', async () => {
    const db = await openDb();
    await new Promise<void>((res, rej) => {
      const tx = db.transaction('saves', 'readwrite');
      tx.objectStore('saves').put({ id: AUTOSAVE_ID, junk: true });
      tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error);
    });
    expect((await readSave()).status).toBe('corrupt');
  });
  it('persists settings', async () => {
    await writeSettings({ keys: { ...DEFAULT_KEYS, interact: 'KeyF' } });
    expect((await readSettings()).keys.interact).toBe('KeyF');
  });
});
