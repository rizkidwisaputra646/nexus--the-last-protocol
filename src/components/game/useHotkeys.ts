'use client';
import { useEffect } from 'react';
import { endDialogue } from '@/game/systems/dialogue';
import { settingsStore } from '@/lib/progression/state';
import { setOverlay, uiStore } from '@/lib/ui/uiStore';

const typing = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  return !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
};

/** Global UI hotkeys: Esc (pause/close), inventory, journal. */
export function useHotkeys() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const ui = uiStore.get();
      if (ui.screen !== 'game' || e.repeat) return;
      if (e.code === 'Escape') {
        if (ui.overlay === 'none') setOverlay('pause');
        else if (ui.overlay === 'dialogue') endDialogue();
        else if (ui.overlay === 'settings') setOverlay(ui.settingsFrom === 'pause' ? 'pause' : 'none');
        else if (ui.overlay === 'computer' || ui.overlay === 'combat' || ui.overlay === 'ending') return;
        else setOverlay('none');
        return;
      }
      if (typing(e.target) || ui.overlay === 'computer') return;
      const keys = settingsStore.get().keys;
      if (e.code === keys.inventory) setOverlay(ui.overlay === 'inventory' ? 'none' : ui.overlay === 'none' ? 'inventory' : ui.overlay);
      else if (e.code === keys.journal) setOverlay(ui.overlay === 'journal' ? 'none' : ui.overlay === 'none' ? 'journal' : ui.overlay);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
