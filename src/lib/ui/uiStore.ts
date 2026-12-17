import { createStore } from '@/lib/utilities/store';

export type Screen = 'menu' | 'game';
export type Overlay = 'none' | 'dialogue' | 'computer' | 'inventory' | 'journal' | 'pause' | 'settings' | 'combat' | 'ending' | 'achievements';

export interface Toast {
  id: number;
  text: string;
}

export interface UiState {
  screen: Screen;
  overlay: Overlay;
  /** Timestamp of the last overlay transition; used to swallow stale key presses. */
  overlayChangedAt: number;
  dialogue: { id: string; nodeId: string } | null;
  computerId: string | null;
  combatEncounterId: string | null;
  endingKind: 'normal' | 'hidden' | null;
  prompt: string | null;
  /** False from the moment a game starts until the Phaser scene has finished building the world. */
  sceneReady: boolean;
  toasts: Toast[];
  /** Where Settings was opened from, so Back returns there. */
  settingsFrom: 'menu' | 'pause';
}

export const uiStore = createStore<UiState>({
  screen: 'menu',
  overlay: 'none',
  overlayChangedAt: 0,
  dialogue: null,
  computerId: null,
  combatEncounterId: null,
  endingKind: null,
  prompt: null,
  sceneReady: false,
  toasts: [],
  settingsFrom: 'menu',
});

export function setOverlay(overlay: Overlay) {
  uiStore.set((s) => (s.overlay === overlay ? s : { ...s, overlay, overlayChangedAt: performance.now() }));
}
export function setPrompt(prompt: string | null) {
  uiStore.set((s) => (s.prompt === prompt ? s : { ...s, prompt }));
}

let toastId = 1;
export function pushToast(text: string) {
  const id = toastId++;
  uiStore.set((s) => ({ ...s, toasts: [...s.toasts.slice(-3), { id, text }] }));
  setTimeout(() => uiStore.set((s) => ({ ...s, toasts: s.toasts.filter((t) => t.id !== id) })), 3800);
}
