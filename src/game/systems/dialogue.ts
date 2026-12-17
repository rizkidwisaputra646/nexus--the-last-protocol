import type { DialogueDef, DialogueNode, DialogueVariant } from '@/types';
import { DIALOGUES } from '@/data/dialogues';
import { applyEffects } from '@/lib/progression/effects';
import { checkCond } from '@/lib/progression/state';
import { setOverlay, uiStore } from '@/lib/ui/uiStore';

export function pickVariant(variants: DialogueVariant[]): string | null {
  return variants.find((v) => checkCond(v.when))?.dialogue ?? null;
}

function enter(def: DialogueDef, nodeId: string): void {
  const node = def.nodes[nodeId];
  if (!node) {
    endDialogue();
    return;
  }
  applyEffects(node.effects);
  uiStore.set((s) => ({ ...s, dialogue: { id: def.id, nodeId } }));
}

export function startDialogue(id: string): void {
  const def = DIALOGUES[id];
  if (!def) throw new Error(`Unknown dialogue: ${id}`);
  setOverlay('dialogue');
  enter(def, def.start);
}

export function endDialogue(): void {
  uiStore.set((s) => ({ ...s, dialogue: null }));
  if (uiStore.get().overlay === 'dialogue') setOverlay('none');
}

export function currentNode(): { def: DialogueDef; node: DialogueNode } | null {
  const d = uiStore.get().dialogue;
  if (!d) return null;
  const def = DIALOGUES[d.id];
  const node = def?.nodes[d.nodeId];
  return def && node ? { def, node } : null;
}

/** Advance a node that has no choices. */
export function advanceDialogue(): void {
  const cur = currentNode();
  if (!cur) return;
  if (cur.node.choices?.length) return; // must choose
  if (cur.node.next) enter(cur.def, cur.node.next);
  else endDialogue();
}

export function chooseDialogue(index: number): void {
  const cur = currentNode();
  if (!cur?.node.choices) return;
  const visible = cur.node.choices.filter((c) => checkCond(c.requires));
  const choice = visible[index];
  if (!choice) return;
  applyEffects(choice.effects);
  if (choice.next) enter(cur.def, choice.next);
  else endDialogue();
}
