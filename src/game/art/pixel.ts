import { P } from './palette';

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number): { c: HTMLCanvasElement; g: Ctx } {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.imageSmoothingEnabled = false;
  return { c, g };
}

export const rect = (g: Ctx, color: string, x: number, y: number, w: number, h: number) => {
  g.fillStyle = color;
  g.fillRect(x, y, w, h);
};
export const dot = (g: Ctx, color: string, x: number, y: number) => rect(g, color, x, y, 1, 1);

/** Pixel-perfect Bresenham line. */
export function line(g: Ctx, color: string, x0: number, y0: number, x1: number, y1: number) {
  g.fillStyle = color;
  let dx = Math.abs(x1 - x0);
  const sx = x0 < x1 ? 1 : -1;
  let dy = -Math.abs(y1 - y0);
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  for (;;) {
    g.fillRect(x0, y0, 1, 1);
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) { err += dy; x0 += sx; }
    if (e2 <= dx) { err += dx; y0 += sy; }
  }
}

/** Filled rectangle with a light top/left edge and dark bottom/right edge (3-tone bevel). */
export function bevel(g: Ctx, x: number, y: number, w: number, h: number, base: string, light: string, dark: string) {
  rect(g, base, x, y, w, h);
  rect(g, light, x, y, w, 1);
  rect(g, light, x, y, 1, h);
  rect(g, dark, x, y + h - 1, w, 1);
  rect(g, dark, x + w - 1, y, 1, h);
}

export { hash } from './hashShared';

const hexToRgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

/**
 * 1px outline around every opaque pixel (4-neighbourhood). Applying the same pass to
 * characters, enemies and props is what makes them read as one art style.
 */
export function outline(c: HTMLCanvasElement, color: string = P.ink): HTMLCanvasElement {
  const g = c.getContext('2d')!;
  const { width: w, height: h } = c;
  const img = g.getImageData(0, 0, w, h);
  const src = img.data;
  const out = new Uint8ClampedArray(src);
  const [r, gg, b] = hexToRgb(color);
  const solid = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && src[(y * w + x) * 4 + 3] > 40;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4;
      if (src[i + 3] > 40) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        out[i] = r; out[i + 1] = gg; out[i + 2] = b; out[i + 3] = 255;
      }
    }
  }
  img.data.set(out);
  g.putImageData(img, 0, 0);
  return c;
}

/** Soft ground shadow drawn *behind* existing pixels. */
export function groundShadow(g: Ctx, x: number, y: number, w: number, h: number, alpha = 0.4) {
  g.save();
  g.globalCompositeOperation = 'destination-over';
  g.fillStyle = `rgba(2,4,16,${alpha})`;
  g.fillRect(x + 1, y, w - 2, h);
  g.fillRect(x, y + 1, w, Math.max(1, h - 2));
  g.restore();
}

/** Tiny 3x5 pixel font (only the glyphs we need for in-world signage). */
const GLYPHS: Record<string, string[]> = {
  A: ['010', '101', '111', '101', '101'],
  C: ['011', '100', '100', '100', '011'],
  E: ['111', '100', '110', '100', '111'],
  N: ['10001', '11001', '10101', '10011', '10001'],
  O: ['010', '101', '101', '101', '010'],
  R: ['110', '101', '110', '101', '101'],
  X: ['101', '101', '010', '101', '101'],
  I: ['111', '010', '010', '010', '111'],
  T: ['111', '010', '010', '010', '010'],
  S: ['011', '100', '010', '001', '110'],
  B: ['110', '101', '110', '101', '110'],
  L: ['100', '100', '100', '100', '111'],
  U: ['101', '101', '101', '101', '111'],
  ' ': ['000', '000', '000', '000', '000'],
};
export function pixelText(g: Ctx, text: string, x: number, y: number, color: string, scale = 1) {
  let cx = x;
  for (const ch of text) {
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    glyph.forEach((row, ry) =>
      [...row].forEach((bit, rx) => {
        if (bit === '1') rect(g, color, cx + rx * scale, y + ry * scale, scale, scale);
      }),
    );
    cx += (glyph[0].length + 1) * scale;
  }
}
