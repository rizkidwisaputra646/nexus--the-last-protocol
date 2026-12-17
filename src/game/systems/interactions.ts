import type { Interaction } from '@/types';
import { gameStore, hasItem, unlockDoor } from '@/lib/progression/state';
import { setOverlay, uiStore, pushToast } from '@/lib/ui/uiStore';
import { pickVariant, startDialogue } from './dialogue';

export function openComputer(computerId: string) {
  uiStore.set((s) => ({ ...s, computerId }));
  setOverlay('computer');
}

export function runInteraction(def: Interaction): void {
  switch (def.kind) {
    case 'dialogue': {
      const id = pickVariant(def.variants);
      if (id) startDialogue(id);
      return;
    }
    case 'computer':
      openComputer(def.computerId);
      return;
    case 'door': {
      if (gameStore.get().unlockedDoors.includes(def.doorId)) return;
      if (def.requiresItem && hasItem(def.requiresItem)) {
        unlockDoor(def.doorId);
        pushToast('Door unlocked');
        if (def.unlockDialogue) startDialogue(def.unlockDialogue);
      } else {
        startDialogue(def.lockedDialogue);
      }
      return;
    }
  }
}
