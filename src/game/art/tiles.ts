import { MAP_H, MAP_W, TILE, type Cell, type Zone } from '@/data/chapters/world';
import { P } from './palette';
import { bevel, dot, hash, line, makeCanvas, pixelText, rect, type Ctx } from './pixel';

const FLOOR: Record<Zone, { a: string; b: string; hi: string; lo: string; accent: string }> = {
  office: { a: '#182349', b: '#1a264d', hi: '#26357a', lo: '#0e1636', accent: P.cyan600 },
  lab: { a: '#12304a', b: '#143450', hi: '#1f4d74', lo: '#0a1c30', accent: P.cyan500 },
  archive: { a: '#1d1a42', b: '#201c48', hi: '#33307a', lo: '#100e2c', accent: P.magenta700 },
  noc: { a: '#151a48', b: '#171d50', hi: '#2c3894', lo: '#0b0f2e', accent: P.blue500 },
  it: { a: '#102a3a', b: '#122e40', hi: '#1d5068', lo: '#091a26', accent: P.green600 },
  core: { a: '#241024', b: '#281228', hi: '#4a1d4a', lo: '#140814', accent: P.red500 },
  secret: { a: '#1b2618', b: '#1e2a1b', hi: '#324a2c', lo: '#0d140b', accent: P.amber500 },
};

export function paintFloorTile(g: Ctx, px: number, py: number, zone: Zone, tx: number, ty: number) {
  const f = FLOOR[zone];
  rect(g, hash(tx, ty) > 0.5 ? f.a : f.b, px, py, TILE, TILE);
  rect(g, f.hi, px, py, TILE, 1);
  rect(g, f.hi, px, py, 1, TILE);
  rect(g, f.lo, px, py + TILE - 1, TILE, 1);
  rect(g, f.lo, px + TILE - 1, py, 1, TILE);
  for (const [cx, cy] of [[3, 3], [TILE - 4, 3], [3, TILE - 4], [TILE - 4, TILE - 4]]) dot(g, f.lo, px + cx, py + cy);
  if ((tx + ty) % 4 === 0) rect(g, f.lo, px + 15, py + 1, 1, TILE - 2); // seam every few tiles
  for (let i = 0; i < 3; i++) if (hash(tx * 7 + i, ty * 3) > 0.7) dot(g, f.hi, px + 5 + Math.floor(hash(i, tx) * 22), py + 5 + Math.floor(hash(ty, i) * 22));
}

function paintWall(g: Ctx, px: number, py: number, front: boolean, tx: number, ty: number) {
  if (!front) {
    rect(g, P.steel700, px, py, TILE, TILE);
    rect(g, P.steel600, px, py, TILE, 2);
    rect(g, P.navy800, px, py + TILE - 2, TILE, 2);
    return;
  }
  rect(g, P.steel500, px, py, TILE, 9); // cap
  rect(g, P.steel400, px, py, TILE, 1);
  rect(g, P.steel700, px, py + 8, TILE, 1);
  rect(g, P.navy700, px, py + 9, TILE, TILE - 9); // face
  rect(g, P.navy600, px, py + 9, TILE, 1);
  rect(g, P.navy800, px + 15, py + 10, 2, TILE - 13); // panel seam
  rect(g, P.navy800, px, py + 20, TILE, 1); // groove
  rect(g, P.steel700, px + 3, py + 13, 8, 2);
  rect(g, P.navy900, px, py + TILE - 3, TILE, 3);
  if ((tx + ty) % 3 !== 0) { rect(g, P.cyan500, px + 1, py + 9, TILE - 2, 1); rect(g, 'rgba(55,214,240,0.18)', px, py + 10, TILE, 2); } // neon trim
}

function hex(g: Ctx, cx: number, cy: number, r: number, color: string) {
  const pts: [number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i + Math.PI / 6;
    pts.push([Math.round(cx + Math.cos(a) * r), Math.round(cy + Math.sin(a) * r)]);
  }
  for (let i = 0; i < 6; i++) line(g, color, ...pts[i], ...pts[(i + 1) % 6]);
}

function paintRug(g: Ctx, tx: number, ty: number, tw: number, th: number) {
  const x = tx * TILE, y = ty * TILE, w = tw * TILE, h = th * TILE;
  bevel(g, x, y, w, h, P.navy800, P.navy600, P.navy900);
  rect(g, P.navy900, x + 6, y + 6, w - 12, h - 12);
  rect(g, '#0f1738', x + 8, y + 8, w - 16, h - 16);
  for (let i = 0; i < 4; i++) rect(g, P.navy700, x + 8, y + 12 + i * 3, 10, 1);
  const cx = x + w / 2, cy = y + h / 2 - 14;
  hex(g, cx, cy, 36, P.cyan600);
  hex(g, cx, cy, 30, P.steel500);
  hex(g, cx, cy, 24, P.cyan500);
  pixelText(g, 'N', Math.round(cx - 12), Math.round(cy - 12), P.cyan400, 5);
  pixelText(g, 'NEXACORE', Math.round(cx - 60), Math.round(cy + 46), P.steel400, 3);
}

function hazard(g: Ctx, x: number, y: number, w: number, h: number) {
  for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) rect(g, ((xx + yy) >> 3) & 1 ? P.ink : P.amber500, x + xx, y + yy, 1, 1);
  rect(g, P.ink, x, y, w, 1); rect(g, P.ink, x, y + h - 1, w, 1);
}

export function drawMap(grid: Cell[][]): HTMLCanvasElement {
  const { c, g } = makeCanvas(MAP_W * TILE, MAP_H * TILE);
  rect(g, P.void, 0, 0, c.width, c.height);
  for (let y = 0; y < MAP_H; y++) {
    for (let x = 0; x < MAP_W; x++) {
      const cell = grid[y][x];
      const px = x * TILE, py = y * TILE;
      if (cell.kind === 'void') continue;
      if (cell.kind === 'wall') {
        const below = grid[y + 1]?.[x];
        paintWall(g, px, py, !!below && (below.kind === 'floor' || below.kind === 'door'), x, y);
      } else {
        paintFloorTile(g, px, py, cell.zone, x, y);
        if (cell.kind === 'door') { rect(g, P.steel700, px, py, TILE, TILE); rect(g, P.navy800, px + 2, py + 2, TILE - 4, TILE - 4); }
      }
    }
  }
  paintRug(g, 4, 17, 7, 6);
  hazard(g, 1 * TILE, 23 * TILE + 8, 4 * TILE, 16); // entrance
  hazard(g, 18 * TILE + 2, 6 * TILE + 2, TILE - 4, TILE - 4); // lab door threshold
  hazard(g, 29 * TILE + 2, 11 * TILE + 2, TILE - 4, TILE - 4); // archive door threshold
  return c;
}

/** Soft additive light used for monitor/lamp pools. */
export function drawGlow(size = 64): HTMLCanvasElement {
  const { c, g } = makeCanvas(size, size);
  const grad = g.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.35)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  return c;
}

/** Hex emblem used on the main menu. */
export function drawLogo(): HTMLCanvasElement {
  const { c, g } = makeCanvas(84, 84);
  hex(g, 42, 42, 38, P.cyan600);
  hex(g, 42, 42, 32, P.steel500);
  hex(g, 42, 42, 26, P.cyan400);
  pixelText(g, 'N', 30, 29, P.cyan300, 5);
  return c;
}

/** Small repeating floor tile used as the menu backdrop. */
export function drawFloorPattern(): HTMLCanvasElement {
  const { c, g } = makeCanvas(64, 64);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) paintFloorTile(g, x * 32, y * 32, 'office', x + 3, y + 5);
  return c;
}
