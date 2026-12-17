import type { KeyAction } from '@/types';
import { settingsStore } from '@/lib/progression/state';

const ARROWS: Partial<Record<KeyAction, string>> = {
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};

const isTypingTarget = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  if (!el || !el.tagName) return false;
  return el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable;
};

/**
 * Own keyboard layer (instead of Phaser's) so key bindings are configurable,
 * and so typing in React UI (terminal, login) is never hijacked by the game.
 */
export class InputManager {
  private down = new Set<string>();
  private pressed = new Set<KeyAction>();

  private onKeyDown = (e: KeyboardEvent) => {
    if (isTypingTarget(e.target)) return;
    this.down.add(e.code);
    if (e.repeat) return;
    const keys = settingsStore.get().keys;
    (Object.keys(keys) as KeyAction[]).forEach((a) => {
      if (keys[a] === e.code || ARROWS[a] === e.code) this.pressed.add(a);
    });
  };
  private onKeyUp = (e: KeyboardEvent) => {
    this.down.delete(e.code);
  };
  private onBlur = () => {
    this.down.clear();
    this.pressed.clear();
  };

  attach() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
  }
  detach() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
  }
  isDown(action: KeyAction): boolean {
    const code = settingsStore.get().keys[action];
    const alt = ARROWS[action];
    return this.down.has(code) || (alt !== undefined && this.down.has(alt));
  }
  consumePress(action: KeyAction): boolean {
    return this.pressed.delete(action);
  }
  clearPressed() {
    this.pressed.clear();
  }
}
