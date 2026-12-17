import { P } from './palette';
import { dot, groundShadow, makeCanvas, outline, rect, type Ctx } from './pixel';

export type Dir = 'down' | 'up' | 'left' | 'right';
export const FRAMES = 3; // 0 idle, 1 / 2 alternate steps

export interface Look {
  skin: string;
  skinShade: string;
  hair: string;
  hairLight: string;
  jacket: [string, string, string]; // dark, mid, light
  collar: string;
  accent: string;
  pants: string;
  boots: string;
  glasses?: boolean;
  cap?: boolean;
  coat?: boolean; // long lab coat
  ponytail?: boolean;
  spiky?: boolean;
}

export const LOOKS: Record<string, Look> = {
  player: {
    skin: P.skinA, skinShade: P.skinB, hair: '#12163a', hairLight: '#34408a',
    jacket: [P.navy700, P.navy600, P.blue500], collar: P.white, accent: P.cyan400,
    pants: P.navy800, boots: P.ink, spiky: true,
  },
  maya: {
    skin: P.skinB, skinShade: P.skinC, hair: '#3a2018', hairLight: '#5c3626',
    jacket: ['#2b2760', '#3d3790', '#5750b8'], collar: P.white, accent: P.cyan400,
    pants: P.navy800, boots: P.ink, ponytail: true,
  },
  rafi: {
    skin: P.skinC, skinShade: '#7d5233', hair: '#161826', hairLight: '#3a4166',
    jacket: ['#1f3a3a', '#2d5252', '#3f7070'], collar: '#9fc4c4', accent: P.red500,
    pants: '#17262c', boots: P.ink, cap: true,
  },
  lina: {
    skin: P.skinA, skinShade: P.skinB, hair: '#6b3a1c', hairLight: '#8d5328',
    jacket: ['#aab8d6', '#d4defa', '#f1f6ff'], collar: P.cyan400, accent: P.green400,
    pants: P.navy700, boots: P.ink, glasses: true, coat: true,
  },
};

function head(g: Ctx, l: Look, dir: Dir, oy: number) {
  const y = (v: number) => v + oy;
  // skull
  rect(g, l.skin, 6, y(5), 12, 9);
  rect(g, l.skin, 5, y(7), 14, 5);
  rect(g, l.skinShade, 6, y(13), 12, 1); // jaw shade
  if (dir === 'down' || dir === 'up') {
    rect(g, l.skinShade, 5, y(10), 1, 2);
    rect(g, l.skinShade, 18, y(10), 1, 2);
  }
  if (dir === 'down') {
    // eyes 2x2 with highlight
    for (const ex of [8, 14]) {
      rect(g, '#14122e', ex, y(9), 2, 3);
      dot(g, P.cyan300, ex, y(9));
    }
    rect(g, l.skinShade, 11, y(13), 2, 1); // mouth
    rect(g, 'rgba(220,90,90,0.28)', 7, y(11), 2, 1);
    rect(g, 'rgba(220,90,90,0.28)', 15, y(11), 2, 1);
    if (l.glasses) {
      rect(g, P.cyan300, 7, y(8), 4, 1); rect(g, P.cyan300, 13, y(8), 4, 1);
      rect(g, P.cyan300, 7, y(12), 4, 1); rect(g, P.cyan300, 13, y(12), 4, 1);
      rect(g, P.cyan300, 11, y(9), 2, 1);
    }
  } else if (dir === 'left' || dir === 'right') {
    const ex = dir === 'left' ? 8 : 14;
    rect(g, '#14122e', ex, y(9), 2, 3);
    dot(g, P.cyan300, ex, y(9));
    dot(g, l.skinShade, dir === 'left' ? 6 : 17, y(11)); // nose
    if (l.glasses) rect(g, P.cyan300, ex - 1, y(8), 4, 1);
  }
  // hair
  const hair = l.hair, hl = l.hairLight;
  if (dir === 'up') {
    rect(g, hair, 5, y(3), 14, 11);
    rect(g, hl, 8, y(5), 3, 1); rect(g, hl, 13, y(7), 3, 1);
  } else {
    rect(g, hair, 5, y(3), 14, 4);
    rect(g, hair, 5, y(3), 2, 8); rect(g, hair, 17, y(3), 2, 8);
    if (dir === 'down') {
      // fringe with spikes
      rect(g, hair, 7, y(6), 3, 1); rect(g, hair, 12, y(6), 5, 1); rect(g, hair, 10, y(6), 1, 2); rect(g, hair, 15, y(6), 1, 2);
    } else {
      rect(g, hair, dir === 'left' ? 11 : 5, y(3), 8, 8);
      rect(g, hair, dir === 'left' ? 6 : 12, y(6), 6, 1);
    }
    rect(g, hl, 8, y(4), 4, 1);
  }
  if (l.spiky) {
    for (const [sx, sh] of [[6, 2], [9, 3], [12, 3], [15, 2]] as const) rect(g, hair, sx, y(3 - sh + 1), 3, sh);
    dot(g, hl, 10, y(1)); dot(g, hl, 13, y(1));
  }
  if (l.ponytail && dir !== 'down') {
    const px = dir === 'left' ? 17 : dir === 'right' ? 5 : 16;
    rect(g, hair, px, y(7), 3, 7); rect(g, hl, px, y(8), 1, 4);
  }
  if (l.ponytail && dir === 'down') { rect(g, hair, 4, y(8), 2, 5); rect(g, hair, 18, y(8), 2, 5); }
  if (l.cap) {
    rect(g, '#16282c', 5, y(2), 14, 4);
    rect(g, '#26454a', 5, y(2), 14, 1);
    if (dir === 'down') { rect(g, '#0f1d20', 6, y(6), 12, 1); dot(g, P.red500, 11, y(3)); dot(g, P.red500, 12, y(3)); }
    if (dir === 'left') rect(g, '#0f1d20', 3, y(5), 6, 2);
    if (dir === 'right') rect(g, '#0f1d20', 15, y(5), 6, 2);
  }
}

function body(g: Ctx, l: Look, dir: Dir, frame: number) {
  const bob = frame === 0 ? 0 : -1;
  const [jd, jm, jl] = l.jacket;
  const side = dir === 'left' || dir === 'right';
  // legs (drawn first, under the torso)
  const legTop = 22 + (l.coat ? 2 : 0);
  const stride = frame === 0 ? 0 : 2;
  const leg = (x: number, up: number) => {
    rect(g, l.pants, x, legTop, 4, 6 - up);
    rect(g, l.boots, x, legTop + 5 - up, 4, 2);
  };
  if (side) {
    const fwd = frame === 1 ? 2 : frame === 2 ? -2 : 0;
    rect(g, l.pants, 8 + fwd, legTop, 4, 6); rect(g, l.boots, 8 + fwd + (dir === 'left' ? -1 : 1), legTop + 5, 5, 2);
    rect(g, l.pants, 12 - fwd, legTop, 4, 6); rect(g, l.boots, 12 - fwd + (dir === 'left' ? -1 : 1), legTop + 5, 5, 2);
  } else {
    leg(7, frame === 1 ? stride : 0);
    leg(13, frame === 2 ? stride : 0);
  }
  // torso
  const t = 15 + bob;
  const tw = side ? 9 : 12;
  const tx = side ? 7 : 6;
  rect(g, jm, tx, t, tw, 8);
  rect(g, jl, tx, t, 2, 7);
  rect(g, jd, tx + tw - 2, t, 2, 8);
  rect(g, jd, tx, t + 7, tw, 1); // hem shade
  if (l.coat) { rect(g, jm, tx - 1, t + 8, tw + 2, 4); rect(g, jd, tx - 1, t + 11, tw + 2, 1); rect(g, jl, tx - 1, t + 8, 2, 3); }
  if (dir === 'down') {
    rect(g, l.collar, 9, t, 6, 2); rect(g, jd, 11, t + 1, 2, 1); // V collar
    rect(g, l.accent, 11, t + 3, 2, 4); // zip / badge
    dot(g, jl, 8, t + 4);
  } else if (dir === 'up') {
    rect(g, jd, 9, t, 6, 1);
    rect(g, jl, 10, t + 3, 4, 1);
  } else {
    rect(g, l.collar, dir === 'left' ? 7 : 13, t, 3, 2);
    rect(g, l.accent, dir === 'left' ? 8 : 14, t + 4, 2, 2);
  }
  // arms
  const swing = frame === 1 ? 1 : frame === 2 ? -1 : 0;
  if (side) {
    const ax = dir === 'left' ? 9 : 12;
    rect(g, jd, ax, t + 1 + swing, 3, 6); rect(g, l.skin, ax, t + 6 + swing, 3, 2);
  } else {
    rect(g, jd, 4, t + 1 + swing, 3, 6); rect(g, l.skin, 4, t + 6 + swing, 3, 2);
    rect(g, jd, 17, t + 1 - swing, 3, 6); rect(g, l.skin, 17, t + 6 - swing, 3, 2);
  }
}

export function drawCharacter(look: string, dir: Dir, frame: number): HTMLCanvasElement {
  const l = LOOKS[look];
  const { c, g } = makeCanvas(24, 32);
  const bob = frame === 0 ? 0 : -1;
  // when walking up the head hides the torso collar; keep draw order simple per direction
  body(g, l, dir, frame);
  head(g, l, dir, bob);
  outline(c);
  groundShadow(g, 5, 29, 14, 3, 0.45);
  return c;
}

/** Bust used for dialogue / HUD portraits: head + shoulders, scaled by the caller. */
export function drawPortrait(look: string): HTMLCanvasElement {
  const src = drawCharacter(look, 'down', 0);
  const { c, g } = makeCanvas(24, 22);
  g.drawImage(src, 0, 0, 24, 22, 0, 0, 24, 22);
  return c;
}
