import type { DialogueDef } from '@/types';
import { prologueDialogues } from './prologue';
import { chapter1Dialogues } from './chapter1';
import { chapters45Dialogues } from './chapters4_5';

export const DIALOGUES: Record<string, DialogueDef> = Object.fromEntries(
  [...prologueDialogues, ...chapter1Dialogues, ...chapters45Dialogues].map((d) => [d.id, d]),
);
