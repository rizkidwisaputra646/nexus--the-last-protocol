import { P } from './palette';
import { bevel, dot, groundShadow, hash, line, makeCanvas, outline, rect, type Ctx } from './pixel';

type Painter = (g: Ctx, w: number, h: number) => void;
export interface PropDef {
  tiles: [number, number]; // width, height in tiles
  paint: Painter;
  shadow?: boolean; // ground shadow (false for wall-mounted objects)
}

type ScreenKind = 'adrian' | 'lab' | 'off' | 'alert';

function screen(g: Ctx, x: number, y: number, w: number, h: number, kind: ScreenKind, seed = 0) {
  rect(g, P.navy900, x, y, w, h);
  rect(g, P.steel600, x, y, w, 1); // bezel highlight
  const ix = x + 2, iy = y + 2, iw = w - 4, ih = h - 5;
  const bg = { adrian: P.navy700, lab: P.navy800, off: P.navy900, alert: '#2a0b22' }[kind];
  rect(g, bg, ix, iy, iw, ih);
  if (kind === 'off') {
    line(g, P.navy700, ix + 1, iy + ih - 2, ix + 5, iy + 1);
    line(g, P.navy700, ix + 5, iy + ih - 2, ix + 9, iy + 1);
    return;
  }
  const c1 = { adrian: P.cyan400, lab: P.green400, alert: P.red400 }[kind];
  const c2 = { adrian: P.blue400, lab: P.cyan500, alert: P.magenta400 }[kind];
  rect(g, c2, ix, iy, iw, 2); // title strip
  for (let i = 0; i < 3; i++) rect(g, c1, ix + 1, iy + 4 + i * 3, Math.max(3, Math.floor(iw * (0.35 + 0.4 * hash(i + seed, 3)))), 1);
  rect(g, c2, ix + iw - 8, iy + 4, 6, 6);
  if (kind === 'lab') {
    line(g, P.green400, ix + 1, iy + ih - 2, ix + 4, iy + ih - 5);
    line(g, P.green400, ix + 4, iy + ih - 5, ix + 7, iy + ih - 3);
    line(g, P.green400, ix + 7, iy + ih - 3, ix + 11, iy + ih - 6);
  }
  if (kind === 'alert') for (let i = 0; i < 2; i++) rect(g, P.magenta500, ix + 2 + i * 9, iy + 7, 6, 1);
}

function workstation(kind: ScreenKind): Painter {
  return (g, w, h) => {
    // desk body
    bevel(g, 3, 27, w - 6, 20, P.steel600, P.steel400, P.steel700);
    rect(g, P.steel500, 4, 28, w - 8, 2);
    rect(g, P.navy700, 3, 47, w - 6, 8);
    rect(g, P.navy800, 3, 54, w - 6, 1);
    for (const x of [14, 48, 82]) rect(g, P.navy800, x, 49, 1, 5);
    rect(g, P.cyan600, 6, 50, 6, 1); // under-desk light strip hint
    // monitors
    for (const [mx, s] of [[13, 0], [53, 5]] as const) {
      screen(g, mx, 5, 30, 22, kind, s);
      rect(g, P.steel700, mx + 12, 27, 6, 3);
      rect(g, P.steel600, mx + 9, 29, 12, 2);
    }
    // keyboard + mouse + mug + sticky
    rect(g, P.navy900, 33, 36, 30, 7);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 9; k++) dot(g, P.steel500, 35 + k * 3, 37 + i * 2);
    rect(g, P.navy900, 68, 38, 4, 5); dot(g, P.steel400, 69, 39);
    rect(g, P.white, 8, 36, 5, 5); rect(g, P.cyan500, 8, 36, 5, 1); rect(g, P.steel300, 13, 38, 1, 2);
    rect(g, P.amber500, 78, 34, 5, 5); rect(g, P.amber300, 78, 34, 5, 1);
    // chair (in front of the desk)
    rect(g, P.navy600, 36, 49, 24, 12);
    rect(g, P.blue500, 37, 50, 22, 2);
    rect(g, P.navy800, 38, 54, 20, 5);
    rect(g, P.cyan600, 38, 52, 20, 1);
    rect(g, P.steel700, 46, 60, 4, 3); rect(g, P.steel700, 40, 62, 16, 1);
  };
}

const rackUnits = (g: Ctx, x: number, y: number, w: number, units: number) => {
  for (let i = 0; i < units; i++) {
    const uy = y + i * 11;
    bevel(g, x, uy, w, 9, P.navy700, P.steel600, P.navy800);
    for (let k = 0; k < 3; k++) rect(g, P.navy900, x + w - 16 + k * 4, uy + 2, 3, 5);
    const col = [P.cyan400, P.green400, P.cyan400, P.magenta400, P.green400][Math.floor(hash(i, x) * 5)];
    for (let k = 0; k < 3; k++) dot(g, k === 1 && hash(i, k) > 0.7 ? P.red400 : col, x + 3 + k * 3, uy + 4);
    rect(g, P.navy900, x + 3, uy + 7, w - 20, 1);
  }
};

const paintRack: Painter = (g, w, h) => {
  bevel(g, 1, 1, w - 2, h - 3, P.navy800, P.steel600, P.navy900);
  rackUnits(g, 5, 5, w - 10, 8);
  rect(g, P.steel700, 1, h - 5, w - 2, 3);
};
const paintRackSmall: Painter = (g, w, h) => {
  bevel(g, 1, 1, w - 2, h - 3, P.navy800, P.steel600, P.navy900);
  rackUnits(g, 4, 5, w - 8, 5);
  rect(g, P.steel700, 1, h - 5, w - 2, 3);
};

const paintPlant: Painter = (g) => {
  bevel(g, 9, 20, 14, 10, P.blue500, P.blue400, P.navy700);
  rect(g, P.navy900, 10, 21, 12, 2);
  // fronds: back layer dark, front layer bright, tip highlight
  const tips: [number, number][] = [[5, 9], [9, 3], [16, 1], [23, 3], [27, 9], [12, 11], [20, 11]];
  for (const [tx, ty] of tips) { line(g, P.green600, 16, 20, tx, ty); line(g, P.green600, 17, 20, tx + 1, ty); }
  for (const [tx, ty] of tips) { line(g, P.green500, 16, 19, tx, ty + 1); line(g, P.green500, 15, 19, tx - 1, ty + 1); dot(g, P.green400, tx, ty + 1); }
};

const paintCoffee: Painter = (g) => {
  bevel(g, 5, 2, 22, 27, P.steel600, P.steel400, P.steel700);
  rect(g, P.navy900, 8, 5, 16, 9); rect(g, P.cyan500, 9, 6, 14, 1); rect(g, P.cyan400, 10, 9, 6, 1); rect(g, P.cyan400, 10, 11, 9, 1);
  rect(g, P.navy800, 9, 17, 14, 8); rect(g, P.white, 13, 20, 6, 5); rect(g, P.red500, 20, 15, 2, 2);
};

const paintFiling: Painter = (g, w, h) => {
  bevel(g, 2, 2, w - 4, h - 4, P.steel600, P.steel400, P.steel700);
  for (let i = 0; i < 3; i++) { const y = 5 + i * 19; rect(g, P.steel700, 5, y, w - 10, 16); rect(g, P.steel500, 5, y, w - 10, 1); rect(g, P.cyan500, 12, y + 7, 8, 2); }
};
const paintCabinet: Painter = (g, w, h) => {
  paintFiling(g, w, h);
  rect(g, P.navy900, 10, 22, 12, 6); rect(g, P.amber500, 13, 24, 6, 2); // sealed lock panel
};

const paintCrate: Painter = (g) => {
  bevel(g, 3, 5, 26, 22, P.steel600, P.steel400, P.steel700);
  rect(g, P.navy800, 3, 14, 26, 3);
  for (let i = 0; i < 4; i++) rect(g, i % 2 ? P.ink : P.amber500, 4 + i * 3, 7, 2, 5);
  rect(g, P.cyan500, 8, 20, 8, 2);
};

const paintShelf: Painter = (g, w, h) => {
  rect(g, P.navy900, 0, 0, w, h);
  bevel(g, 1, 1, w - 2, 7, P.steel600, P.steel400, P.steel700);
  rect(g, P.navy800, 1, 8, w - 2, h - 12);
  for (let x = 5; x < w - 20; x += 24) {
    const bh = 11 + Math.floor(hash(x, 7) * 5);
    bevel(g, x, 8 + (16 - bh), 19, bh, P.steel500, P.steel400, P.navy700);
    rect(g, hash(x, 2) > 0.8 ? P.magenta400 : P.cyan500, x + 4, 12 + (16 - bh), 11, 2);
  }
  rect(g, P.steel700, 1, h - 5, w - 2, 4);
};

const paintBench: Painter = (g, w, h) => {
  bevel(g, 2, 16, w - 4, 26, P.steel500, P.steel300, P.steel600);
  rect(g, P.navy700, 2, 42, w - 4, 12);
  for (const x of [6, w - 10]) rect(g, P.navy900, x, 54, 4, 8);
  rect(g, P.navy900, 10, 8, 22, 16); rect(g, P.navy700, 12, 10, 18, 11); // scope
  line(g, P.cyan400, 13, 17, 16, 12); line(g, P.cyan400, 16, 12, 20, 18); line(g, P.cyan400, 20, 18, 24, 13); line(g, P.cyan400, 24, 13, 28, 16);
  rect(g, P.steel700, 40, 22, 14, 8); rect(g, P.red500, 44, 24, 2, 2); rect(g, P.amber500, 60, 24, 6, 2);
  bevel(g, 76, 14, 20, 14, P.navy600, P.blue500, P.navy800); rect(g, P.cyan400, 80, 19, 3, 3); rect(g, P.cyan400, 89, 19, 3, 3); // drone shell
  rect(g, P.green500, 104, 24, 4, 3); rect(g, P.magenta500, 110, 26, 4, 3);
  line(g, P.navy900, 56, 34, 72, 38); line(g, P.cyan600, 56, 35, 72, 39);
};

const paintSofa: Painter = (g, w, h) => {
  bevel(g, 2, 6, w - 4, 22, P.navy600, P.blue500, P.navy700);
  rect(g, P.cyan600, 4, 9, w - 8, 1);
  bevel(g, 6, 26, w - 12, 20, P.navy700, P.navy600, P.navy800);
  for (let x = 6 + 29; x < w - 12; x += 29) rect(g, P.navy900, x, 27, 1, 18);
  bevel(g, 0, 10, 9, 36, P.navy700, P.navy600, P.navy800);
  bevel(g, w - 9, 10, 9, 36, P.navy700, P.navy600, P.navy800);
};

const paintBoardWall = (kind: 'pin' | 'white'): Painter => (g, w, h) => {
  bevel(g, 1, 2, w - 2, h - 4, kind === 'pin' ? P.navy600 : P.steel600, P.steel400, P.navy900);
  rect(g, kind === 'pin' ? P.navy800 : P.steel300, 3, 4, w - 6, h - 8);
  if (kind === 'pin') {
    rect(g, P.white, 8, 6, 20, 19); rect(g, P.navy800, 10, 8, 16, 13); // photo
    rect(g, P.amber500, 13, 13, 10, 7); rect(g, P.amber500, 13, 11, 2, 2); rect(g, P.amber500, 21, 11, 2, 2); // cat
    dot(g, P.ink, 16, 15); dot(g, P.ink, 20, 15); rect(g, P.white, 14, 21, 12, 2);
    rect(g, P.amber300, 36, 7, 14, 12); rect(g, P.cyan300, 56, 9, 12, 11); rect(g, P.red400, 74, 6, 12, 10);
    for (const x of [17, 42, 61, 79]) dot(g, P.red500, x, 8);
    for (let i = 0; i < 2; i++) { rect(g, P.steel600, 38, 10 + i * 4, 9, 1); rect(g, P.steel600, 58, 12 + i * 4, 7, 1); }
  } else {
    for (let i = 0; i < 4; i++) rect(g, P.steel500, 8, 8 + i * 5, 34 + ((i * 29) % 56), 1);
    rect(g, P.blue400, 9, 10, 30, 1);
    rect(g, P.amber500, w - 26, 12, 12, 9); rect(g, P.amber500, w - 26, 9, 2, 3); rect(g, P.amber500, w - 16, 9, 2, 3); dot(g, P.ink, w - 22, 15); dot(g, P.ink, w - 18, 15);
  }
};

const paintWallScreen: Painter = (g, w, h) => {
  bevel(g, 1, 2, w - 2, h - 4, P.navy800, P.steel600, P.ink);
  for (let i = 0; i < 3; i++) {
    const x = 4 + i * 30;
    rect(g, P.navy900, x, 5, 26, 18); rect(g, P.navy700, x + 1, 6, 24, 16);
    rect(g, i === 1 ? P.cyan500 : P.blue500, x + 1, 6, 24, 2);
    line(g, P.cyan400, x + 3, 19, x + 8, 13); line(g, P.cyan400, x + 8, 13, x + 13, 17); line(g, P.cyan400, x + 13, 17, x + 21, 10);
  }
};

const paintNote: Painter = (g) => {
  rect(g, P.amber500, 9, 11, 14, 13); rect(g, P.amber300, 9, 11, 14, 2);
  rect(g, P.amber600, 11, 16, 10, 1); rect(g, P.amber600, 11, 19, 7, 1);
};

const door = (vertical: boolean, open: boolean): Painter => (g, w, h) => {
  if (vertical) {
    rect(g, P.navy900, 0, 0, w, h);
    if (open) { rect(g, P.green500, 6, 0, 1, h); rect(g, P.green500, 25, 0, 1, h); rect(g, P.steel700, 0, 0, 5, h); return; }
    bevel(g, 5, 0, 22, h, P.steel600, P.steel400, P.steel700);
    rect(g, P.navy800, 15, 0, 2, h);
    rect(g, P.red500, 5, 0, 1, h); rect(g, P.red500, 26, 0, 1, h);
    rect(g, P.navy900, 21, 11, 4, 10); rect(g, P.red400, 22, 14, 2, 4);
  } else {
    rect(g, P.navy900, 0, 0, w, h);
    if (open) { rect(g, P.green500, 0, 6, w, 1); rect(g, P.green500, 0, 25, w, 1); rect(g, P.steel700, 0, 0, w, 5); return; }
    bevel(g, 0, 5, w, 22, P.steel600, P.steel400, P.steel700);
    rect(g, P.navy800, 0, 15, w, 2);
    rect(g, P.red500, 0, 5, w, 1); rect(g, P.red500, 0, 26, w, 1);
    rect(g, P.navy900, 11, 21, 10, 4); rect(g, P.red400, 14, 22, 4, 2);
  }
};

export const PROPS: Record<string, PropDef> = {
  workstation_adrian: { tiles: [3, 2], paint: workstation('adrian'), shadow: true },
  workstation_lab: { tiles: [3, 2], paint: workstation('lab'), shadow: true },
  workstation_off: { tiles: [3, 2], paint: workstation('off'), shadow: true },
  workstation_alert: { tiles: [3, 2], paint: workstation('alert'), shadow: true },
  rack: { tiles: [2, 3], paint: paintRack, shadow: true },
  rack_s: { tiles: [1, 2], paint: paintRackSmall, shadow: true },
  plant: { tiles: [1, 1], paint: paintPlant, shadow: true },
  coffee: { tiles: [1, 1], paint: paintCoffee, shadow: true },
  filing: { tiles: [1, 2], paint: paintFiling, shadow: true },
  cabinet: { tiles: [1, 2], paint: paintCabinet, shadow: true },
  crate: { tiles: [1, 1], paint: paintCrate, shadow: true },
  shelf: { tiles: [6, 1], paint: paintShelf, shadow: true },
  bench: { tiles: [4, 2], paint: paintBench, shadow: true },
  sofa: { tiles: [4, 2], paint: paintSofa, shadow: true },
  pinboard: { tiles: [3, 1], paint: paintBoardWall('pin') },
  whiteboard: { tiles: [4, 1], paint: paintBoardWall('white') },
  wallscreen: { tiles: [3, 1], paint: paintWallScreen },
  note: { tiles: [1, 1], paint: paintNote, shadow: true },
  door_v: { tiles: [1, 1], paint: door(true, false) },
  door_v_open: { tiles: [1, 1], paint: door(true, true) },
  door_h: { tiles: [1, 1], paint: door(false, false) },
  door_h_open: { tiles: [1, 1], paint: door(false, true) },
};

export function drawProp(key: string): HTMLCanvasElement {
  const def = PROPS[key];
  const w = def.tiles[0] * 32;
  const h = def.tiles[1] * 32;
  const { c, g } = makeCanvas(w, h);
  def.paint(g, w, h);
  if (!key.startsWith('door')) outline(c);
  if (def.shadow) groundShadow(g, 2, h - 4, w - 4, 4, 0.35);
  return c;
}
