import type { Effect } from '@/types';
import { ITEMS } from '@/data/items';
import { OBJECTIVES } from '@/data/objectives';
import { playSfx } from '@/lib/audio/soundEngine';
import { pushToast, uiStore } from '@/lib/ui/uiStore';
import {
  addItem,
  addJournal,
  damagePlayer,
  healPlayer,
  removeItem,
  setChapter,
  setEndingSeen,
  setFlag,
  setObjective,
  unlockAchievement,
  unlockDoor,
} from './state';

/** Apply one effect. Idempotent: repeating it never duplicates rewards. */
export function applyEffect(e: Effect): void {
  switch (e.type) {
    case 'item':
      if (addItem(e.id)) {
        const item = ITEMS[e.id];
        playSfx('item_pickup');
        pushToast(`${item?.category === 'key' ? 'Item kunci' : 'Bukti'} didapat: ${item?.name ?? e.id}`);
      }
      break;
    case 'removeItem':
      removeItem(e.id);
      break;
    case 'journal':
      if (addJournal({ id: e.id, title: e.title, text: e.text })) pushToast('Jurnal diperbarui');
      break;
    case 'flag':
      setFlag(e.id);
      break;
    case 'objective':
      if (setObjective(e.id)) pushToast(`Tujuan baru: ${OBJECTIVES[e.id]?.text.split('.')[0] ?? e.id}`);
      break;
    case 'unlockDoor':
      if (unlockDoor(e.id)) {
        playSfx('door_unlock');
        pushToast('Sebuah pintu berhasil dibuka');
      }
      break;
    case 'chapter':
      if (setChapter(e.value)) pushToast(e.value === 0 ? 'Prolog' : `Bab ${e.value} dimulai`);
      break;
    case 'toast':
      pushToast(e.text);
      break;
    case 'heal':
      if (healPlayer(e.amount)) {
        playSfx('heal');
        pushToast(`HP pulih +${e.amount}`);
      }
      break;
    case 'damage':
      damagePlayer(e.amount);
      playSfx('hit_player');
      break;
    case 'achievement':
      if (unlockAchievement(e.id)) {
        playSfx('flag_ok');
        pushToast(`Pencapaian terbuka!`);
      }
      break;
    case 'ending':
      setEndingSeen(e.kind);
      playSfx('victory');
      uiStore.set((s) => ({ ...s, endingKind: e.kind, overlay: 'ending' }));
      break;
    case 'combat':
      uiStore.set((s) => ({ ...s, combatEncounterId: e.encounterId, overlay: 'combat' }));
      break;
  }
}

export function applyEffects(effects: Effect[] | undefined): void {
  effects?.forEach(applyEffect);
}
