import { P } from './palette';
import { bevel, dot, groundShadow, makeCanvas, outline, rect } from './pixel';

/** Enemy sprites share the palette and outline pass. Not used in-game yet (no combat in this build). */
export type EnemyKind = 'drone' | 'crawler' | 'sentry' | 'warden';

export function drawEnemy(kind: EnemyKind): HTMLCanvasElement {
  const size = { drone: [24, 24], crawler: [32, 24], sentry: [24, 32], warden: [48, 48] }[kind];
  const { c, g } = makeCanvas(size[0], size[1]);
  if (kind === 'drone') {
    bevel(g, 4, 6, 16, 12, P.steel500, P.steel300, P.navy700);
    rect(g, P.navy900, 8, 8, 8, 8); rect(g, P.red500, 10, 10, 4, 4); dot(g, P.red400, 10, 10);
    rect(g, P.steel600, 1, 10, 3, 3); rect(g, P.steel600, 20, 10, 3, 3);
    rect(g, P.cyan500, 11, 4, 2, 2);
  } else if (kind === 'crawler') {
    bevel(g, 8, 6, 16, 10, P.navy600, P.blue500, P.navy800);
    rect(g, P.red500, 21, 9, 3, 3); rect(g, P.cyan500, 11, 8, 6, 1);
    for (const [x, d] of [[5, -1], [8, 1], [24, 1], [27, -1]] as const) { rect(g, P.steel500, x, 14, 2, 7); rect(g, P.steel500, x + d, 19, 3, 2); }
  } else if (kind === 'sentry') {
    bevel(g, 6, 10, 12, 16, P.steel600, P.steel400, P.navy700);
    bevel(g, 4, 2, 16, 11, P.navy700, P.blue500, P.navy900);
    rect(g, P.navy900, 7, 5, 10, 5); rect(g, P.cyan400, 9, 6, 6, 3); rect(g, P.red500, 11, 7, 2, 1);
    rect(g, P.magenta500, 8, 18, 8, 2); rect(g, P.steel500, 3, 14, 3, 9); rect(g, P.steel500, 18, 14, 3, 9);
  } else {
    bevel(g, 12, 12, 24, 24, P.navy600, P.blue500, P.navy800);
    bevel(g, 16, 2, 16, 12, P.steel600, P.steel400, P.navy800);
    rect(g, P.navy900, 19, 6, 10, 4); rect(g, P.red500, 21, 7, 6, 2); dot(g, P.red400, 22, 7);
    rect(g, P.red600, 20, 18, 8, 8); rect(g, P.red400, 22, 20, 4, 4);
    bevel(g, 2, 14, 9, 20, P.steel600, P.steel400, P.navy800); bevel(g, 37, 14, 9, 20, P.steel600, P.steel400, P.navy800);
    rect(g, P.red500, 3, 32, 7, 6); rect(g, P.red500, 38, 32, 7, 6); rect(g, P.red400, 4, 34, 5, 1); rect(g, P.red400, 39, 34, 5, 1);
    rect(g, P.navy800, 14, 36, 8, 9); rect(g, P.navy800, 26, 36, 8, 9); rect(g, P.ink, 13, 44, 10, 2); rect(g, P.ink, 25, 44, 10, 2);
  }
  outline(c);
  groundShadow(g, 3, size[1] - 3, size[0] - 6, 3, 0.4);
  return c;
}
