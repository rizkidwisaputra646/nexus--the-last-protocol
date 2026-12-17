import { gameStore, newGameState, setFlag, settingsStore } from './state';
import { createInitialFilesystem } from '@/data/filesystem';
import { resetVfs, vfs } from '@/virtual-os/filesystem/instance';
import { emitGameEvent } from './events';
import { AUTOSAVE_ID, deleteSaves, readSave, readSettings, writeSettings, type LoadStatus } from '@/lib/storage/db';
import { saveNow, startAutosave } from '@/lib/storage/autosave';
import { setOverlay, uiStore } from '@/lib/ui/uiStore';
import { startDialogue } from '@/game/systems/dialogue';
import type { Settings } from '@/types';

let stopAutosave: (() => void) | null = null;

function enterGame() {
  vfs.setReadListener((path) => emitGameEvent({ type: 'file-read', path }));
  uiStore.set((s) => ({ ...s, screen: 'game', overlay: 'none', dialogue: null, computerId: null, prompt: null, sceneReady: false, overlayChangedAt: performance.now() }));
  stopAutosave?.();
  stopAutosave = startAutosave();
}

export async function loadSettingsFromDb() {
  try {
    settingsStore.set(await readSettings());
  } catch {
    /* defaults stay */
  }
}

export async function updateSettings(next: Settings) {
  settingsStore.set(next);
  try {
    await writeSettings(next);
  } catch {
    /* non-fatal */
  }
}

export async function startNewGame() {
  try {
    await deleteSaves();
  } catch {
    /* IndexedDB unavailable: game still playable, just not persistent */
  }
  gameStore.set(newGameState());
  resetVfs();
  enterGame();
  setFlag('intro_seen');
  await saveNow();
  startDialogue('intro');
}

export async function continueGame(): Promise<LoadStatus> {
  const res = await readSave();
  if (!res.record) return res.status;
  gameStore.set(res.record.state);
  const loadedVfs = res.record.vfs;
  const fresh = createInitialFilesystem();
  for (const key of ['archive', 'it', 'noc', 'core'] as const) {
    if (!loadedVfs.children[key] && fresh.children[key]) {
      loadedVfs.children[key] = fresh.children[key];
    }
  }
  const arc = loadedVfs.children['archive'];
  if (arc?.type === 'dir') arc.restrictedTo = ['archivist'];
  vfs.load(loadedVfs);
  enterGame();
  return res.status;
}

export async function quitToMenu() {
  await saveNow();
  stopAutosave?.();
  stopAutosave = null;
  uiStore.set((s) => ({ ...s, screen: 'menu', overlay: 'none', dialogue: null, computerId: null, prompt: null, sceneReady: false }));
  setOverlay('none');
}

export { AUTOSAVE_ID };
