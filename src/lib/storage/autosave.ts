import { gameStore } from '@/lib/progression/state';
import { vfs } from '@/virtual-os/filesystem/instance';
import { writeSave } from './db';
import { buildRecord } from './save';
import { AUTOSAVE_ID } from './db';
import { pushToast } from '@/lib/ui/uiStore';

let timer: ReturnType<typeof setTimeout> | null = null;
let dirty = false;
let started = false;
let failedOnce = false;

export async function saveNow(): Promise<boolean> {
  if (timer) {
    clearTimeout(timer);
    timer = null;
  }
  dirty = false;
  try {
    await writeSave(buildRecord(AUTOSAVE_ID, gameStore.get(), vfs.snapshot()));
    failedOnce = false;
    return true;
  } catch (e) {
    console.error('Autosave failed', e);
    if (!failedOnce) pushToast('Warning: could not write save data (IndexedDB unavailable).');
    failedOnce = true;
    return false;
  }
}

function schedule() {
  dirty = true;
  if (timer) return;
  timer = setTimeout(() => {
    timer = null;
    void saveNow();
  }, 700);
}

/** Begin watching game + filesystem state. Returns a stop function. */
export function startAutosave(): () => void {
  if (started) return () => {};
  started = true;
  const unsubs = [gameStore.subscribe(schedule), vfs.subscribe(schedule)];
  const onHide = () => {
    if (document.visibilityState === 'hidden' && dirty) void saveNow();
  };
  const onUnload = () => {
    if (dirty) void saveNow();
  };
  document.addEventListener('visibilitychange', onHide);
  window.addEventListener('pagehide', onUnload);
  return () => {
    started = false;
    unsubs.forEach((u) => u());
    document.removeEventListener('visibilitychange', onHide);
    window.removeEventListener('pagehide', onUnload);
    if (timer) clearTimeout(timer);
    timer = null;
  };
}
