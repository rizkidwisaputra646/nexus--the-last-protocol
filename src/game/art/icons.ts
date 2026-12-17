import { P } from './palette';
import { bevel, dot, line, makeCanvas, outline, rect, type Ctx } from './pixel';

export type IconKind = 'card' | 'doc' | 'photo' | 'note' | 'chip' | 'terminal' | 'folder' | 'editor' | 'flag' | 'lock' | 'gear' | 'globe' | 'mail' | 'hex' | 'netmon';

const paint: Record<IconKind, (g: Ctx) => void> = {
  card: (g) => { bevel(g, 2, 4, 12, 8, P.blue500, P.blue400, P.navy700); rect(g, P.amber500, 3, 6, 3, 3); rect(g, P.white, 8, 6, 5, 1); rect(g, P.cyan400, 8, 9, 5, 1); },
  doc: (g) => { bevel(g, 3, 2, 10, 12, P.white, P.white, P.steel300); for (let i = 0; i < 4; i++) rect(g, P.steel400, 5, 5 + i * 2, 6, 1); rect(g, P.red500, 5, 4, 3, 1); },
  photo: (g) => { bevel(g, 2, 3, 12, 10, P.white, P.white, P.steel300); rect(g, P.navy700, 3, 4, 10, 6); rect(g, P.amber500, 6, 6, 4, 3); dot(g, P.amber500, 6, 5); dot(g, P.amber500, 9, 5); },
  note: (g) => { rect(g, P.amber500, 3, 3, 10, 10); rect(g, P.amber300, 3, 3, 10, 2); rect(g, P.amber600, 5, 7, 6, 1); rect(g, P.amber600, 5, 9, 4, 1); },
  chip: (g) => { bevel(g, 4, 4, 8, 8, P.navy600, P.blue500, P.navy800); rect(g, P.cyan400, 6, 6, 4, 4); for (let i = 0; i < 3; i++) { rect(g, P.steel300, 2, 5 + i * 2, 2, 1); rect(g, P.steel300, 12, 5 + i * 2, 2, 1); rect(g, P.steel300, 5 + i * 2, 2, 1, 2); rect(g, P.steel300, 5 + i * 2, 12, 1, 2); } },
  terminal: (g) => { bevel(g, 1, 2, 14, 11, P.navy800, P.steel500, P.navy900); line(g, P.cyan400, 3, 5, 5, 7); line(g, P.cyan400, 5, 7, 3, 9); rect(g, P.cyan400, 7, 9, 4, 1); },
  folder: (g) => { rect(g, P.amber600, 2, 4, 6, 2); bevel(g, 2, 5, 12, 8, P.amber500, P.amber300, P.amber600); },
  editor: (g) => { bevel(g, 3, 2, 10, 12, P.steel300, P.white, P.steel500); for (let i = 0; i < 4; i++) rect(g, P.navy600, 5, 4 + i * 2, 4 + (i % 2) * 2, 1); rect(g, P.cyan500, 10, 9, 2, 4); },
  flag: (g) => { rect(g, P.steel300, 3, 2, 1, 12); rect(g, P.red500, 4, 2, 8, 5); rect(g, P.red400, 4, 2, 8, 1); rect(g, P.red600, 4, 6, 8, 1); },
  lock: (g) => { bevel(g, 3, 7, 10, 7, P.amber500, P.amber300, P.amber600); rect(g, P.steel300, 5, 3, 1, 4); rect(g, P.steel300, 10, 3, 1, 4); rect(g, P.steel300, 5, 3, 6, 1); rect(g, P.ink, 7, 9, 2, 3); },
  globe: (g) => {
    const rows = [4, 8, 10, 12, 12, 12, 12, 12, 12, 10, 8, 4];
    rows.forEach((w, i) => rect(g, P.blue500, 8 - w / 2, 2 + i, w, 1));
    rect(g, P.cyan400, 7, 2, 2, 12); rect(g, P.cyan400, 2, 7, 12, 2);
    rect(g, P.blue400, 4, 4, 3, 2); rect(g, P.green500, 9, 9, 3, 2);
  },
  gear: (g) => { rect(g, P.steel400, 6, 2, 4, 12); rect(g, P.steel400, 2, 6, 12, 4); rect(g, P.steel400, 4, 4, 8, 8); rect(g, P.navy800, 6, 6, 4, 4); },
  mail: (g) => { bevel(g, 2, 3, 12, 10, P.steel300, P.white, P.steel500); line(g, P.navy700, 3, 4, 8, 8); line(g, P.navy700, 13, 4, 8, 8); rect(g, P.cyan500, 3, 4, 10, 1); },
  hex: (g) => { bevel(g, 2, 2, 12, 12, P.navy700, P.blue500, P.navy900); rect(g, P.amber300, 4, 4, 3, 2); rect(g, P.cyan400, 9, 4, 3, 2); rect(g, P.green400, 4, 8, 3, 2); rect(g, P.amber300, 9, 8, 3, 2); rect(g, P.cyan400, 4, 11, 8, 1); },
  netmon: (g) => { bevel(g, 1, 2, 14, 11, P.navy800, P.blue500, P.navy900); line(g, P.green400, 2, 9, 5, 6); line(g, P.green400, 5, 6, 8, 10); line(g, P.cyan400, 8, 10, 11, 4); line(g, P.red400, 11, 4, 13, 7); },
};

export function drawIcon(kind: IconKind): HTMLCanvasElement {
  const { c, g } = makeCanvas(16, 16);
  paint[kind](g);
  return outline(c);
}

export const ITEM_ICON: Record<string, IconKind> = {
  adrian_keycard: 'card',
  incident_report: 'doc',
  pinboard_photo: 'photo',
  sticky_b64: 'note',
  sticky_dotfiles: 'note',
  dev_notes: 'doc',
  terminal_history: 'terminal',
  archive_token: 'chip',
  vault_note: 'lock',
  archive_manifest: 'doc',
  office_notes: 'note',
};
