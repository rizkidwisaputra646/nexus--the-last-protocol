import type Phaser from 'phaser';
import type { Cell } from '@/data/chapters/world';
import { drawCharacter, FRAMES, LOOKS, type Dir } from './art/characters';
import { drawProp, PROPS } from './art/props';
import { drawGlow, drawMap } from './art/tiles';
import { dot, makeCanvas, outline, rect } from './art/pixel';
import { P } from './art/palette';

export const characterKey = (look: string, dir: Dir, frame: number) => `char_${look}_${dir}_${frame}`;

function add(scene: Phaser.Scene, key: string, canvas: HTMLCanvasElement) {
  if (!scene.textures.exists(key)) scene.textures.addCanvas(key, canvas);
}

/** Registers every procedurally drawn texture with Phaser (idempotent). */
export function generateTextures(scene: Phaser.Scene, grid: Cell[][]) {
  const px = makeCanvas(1, 1);
  rect(px.g, '#ffffff', 0, 0, 1, 1);
  add(scene, 'px', px.c);

  for (const look of Object.keys(LOOKS)) {
    for (const dir of ['down', 'up', 'left', 'right'] as Dir[]) {
      for (let f = 0; f < FRAMES; f++) add(scene, characterKey(look, dir, f), drawCharacter(look, dir, f));
    }
    add(scene, `npc_${look}`, drawCharacter(look, 'down', 0));
  }
  for (const key of Object.keys(PROPS)) add(scene, key, drawProp(key));

  const marker = makeCanvas(11, 8);
  for (let i = 0; i < 4; i++) rect(marker.g, P.cyan400, i, i, 11 - i * 2, 1);
  dot(marker.g, P.cyan300, 5, 3);
  add(scene, 'marker', outline(marker.c));

  add(scene, 'glow', drawGlow(64));
  add(scene, 'map', drawMap(grid));
}
