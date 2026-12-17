import type { WorldObjectDef } from '@/types';

export const TILE = 32;
export const MAP_W = 82;
export const MAP_H = 25;

export type Zone = 'office' | 'lab' | 'archive' | 'it' | 'noc' | 'core' | 'secret';
export type Cell = { kind: 'void' } | { kind: 'wall' } | { kind: 'floor'; zone: Zone } | { kind: 'door'; zone: Zone };

interface Room {
  zone: Zone;
  x: number;
  y: number;
  w: number;
  h: number;
}
const ROOMS: Room[] = [
  { zone: 'office', x: 1, y: 1, w: 18, h: 23 },
  { zone: 'lab', x: 20, y: 1, w: 20, h: 11 },
  { zone: 'archive', x: 20, y: 13, w: 20, h: 11 },
  { zone: 'it', x: 41, y: 13, w: 19, h: 11 },
  { zone: 'noc', x: 41, y: 1, w: 19, h: 11 },
  { zone: 'core', x: 61, y: 1, w: 20, h: 17 },
  { zone: 'secret', x: 61, y: 19, w: 20, h: 5 },
];
export const DOOR_CELLS: { x: number; y: number; zone: Zone }[] = [
  { x: 19, y: 6, zone: 'office' }, // lab door
  { x: 29, y: 12, zone: 'lab' }, // archive door
  { x: 40, y: 18, zone: 'archive' }, // IT administration door
  { x: 50, y: 12, zone: 'it' }, // network operation center door
  { x: 60, y: 6, zone: 'noc' }, // root core door
  { x: 60, y: 21, zone: 'it' }, // secret room door
];

/** Build the logical tile grid. Walls = any non-room cell touching a walkable cell. */
export function buildGrid(): Cell[][] {
  const g: Cell[][] = Array.from({ length: MAP_H }, () => Array.from({ length: MAP_W }, () => ({ kind: 'void' }) as Cell));
  for (const r of ROOMS)
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) g[y][x] = { kind: 'floor', zone: r.zone };
  for (const d of DOOR_CELLS) g[d.y][d.x] = { kind: 'door', zone: d.zone };
  const walkable = (x: number, y: number) => {
    const c = g[y]?.[x];
    return c && (c.kind === 'floor' || c.kind === 'door');
  };
  for (let y = 0; y < MAP_H; y++)
    for (let x = 0; x < MAP_W; x++) {
      if (g[y][x].kind !== 'void') continue;
      let near = false;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (walkable(x + dx, y + dy)) near = true;
      if (near) g[y][x] = { kind: 'wall' };
    }
  return g;
}

/** Merge horizontal runs of wall cells into rectangles (fewer physics bodies). */
export function wallRects(g: Cell[][]): { x: number; y: number; w: number; h: number }[] {
  const rects: { x: number; y: number; w: number; h: number }[] = [];
  for (let y = 0; y < MAP_H; y++) {
    let x = 0;
    while (x < MAP_W) {
      if (g[y][x].kind === 'wall') {
        const start = x;
        while (x < MAP_W && g[y][x].kind === 'wall') x++;
        rects.push({ x: start * TILE, y: y * TILE, w: (x - start) * TILE, h: TILE });
      } else x++;
    }
  }
  return rects;
}

const dlg = (id: string) => ({ kind: 'dialogue' as const, variants: [{ dialogue: id }] });

const offlinePc = (id: string, tx: number, ty: number, dialogue = 'offline_pc'): WorldObjectDef => ({
  id,
  label: 'Workstation',
  prompt: 'Inspect workstation',
  tx,
  ty,
  w: 3,
  h: 2,
  texture: 'workstation_off',
  solid: true,
  interaction: dlg(dialogue),
});

const INTERACTIVE: WorldObjectDef[] = [
  // ---------------- Main Office (Prologue) ----------------
  {
    id: 'adrian_ws',
    label: "Adrian's Workstation",
    prompt: "Use Adrian's workstation",
    tx: 2,
    ty: 2,
    w: 3,
    h: 2,
    texture: 'workstation_adrian',
    solid: true,
    interaction: { kind: 'computer', computerId: 'adrian_ws' },
  },
  {
    id: 'adrian_drawer',
    label: "Adrian's drawer",
    prompt: "Open Adrian's drawer",
    tx: 5,
    ty: 2,
    w: 1,
    h: 2,
    texture: 'cabinet',
    solid: true,
    interaction: {
      kind: 'dialogue',
      variants: [
        { when: { item: 'adrian_keycard' }, dialogue: 'drawer_empty' },
        { when: { flag: 'report_decrypted' }, dialogue: 'drawer_open' },
        { dialogue: 'drawer_locked' },
      ],
    },
  },
  {
    id: 'pinboard',
    label: 'Pinboard',
    prompt: 'Look at the pinboard',
    tx: 11,
    ty: 0,
    w: 3,
    h: 1,
    texture: 'pinboard',
    solid: false,
    interaction: dlg('pinboard'),
  },
  offlinePc('maya_desk', 4, 9, 'maya_desk'),
  offlinePc('desk_a2', 8, 9),
  offlinePc('desk_a3', 12, 9),
  offlinePc('desk_b1', 4, 13),
  offlinePc('desk_b2', 8, 13),
  offlinePc('desk_b3', 12, 13),
  {
    id: 'coffee',
    label: 'Coffee machine',
    prompt: 'Inspect coffee machine',
    tx: 16,
    ty: 18,
    w: 1,
    h: 1,
    texture: 'coffee',
    solid: true,
    interaction: dlg('coffee'),
  },
  { id: 'sofa', label: 'Sofa', prompt: '', tx: 12, ty: 20, w: 4, h: 2, texture: 'sofa', solid: true },
  {
    id: 'filing',
    label: 'Filing cabinet',
    prompt: 'Inspect filing cabinet',
    tx: 1,
    ty: 8,
    w: 1,
    h: 2,
    texture: 'filing',
    solid: true,
    interaction: dlg('filing'),
  },
  { id: 'plant1', label: 'Plant', prompt: '', tx: 17, ty: 22, w: 1, h: 1, texture: 'plant', solid: true },
  { id: 'plant2', label: 'Plant', prompt: '', tx: 1, ty: 13, w: 1, h: 1, texture: 'plant', solid: true },
  { id: 'plant3', label: 'Plant', prompt: '', tx: 18, ty: 1, w: 1, h: 1, texture: 'plant', solid: true },
  {
    id: 'maya',
    label: 'Maya Santoso',
    prompt: 'Talk to Maya',
    tx: 8,
    ty: 16,
    w: 1,
    h: 1,
    texture: 'npc_maya',
    solid: true,
    npc: { palette: 'maya' },
    interaction: dlg('maya'),
  },
  {
    id: 'rafi',
    label: 'Rafi',
    prompt: 'Talk to Rafi',
    tx: 16,
    ty: 4,
    w: 1,
    h: 1,
    texture: 'npc_rafi',
    solid: true,
    npc: { palette: 'rafi' },
    interaction: dlg('rafi'),
  },
  {
    id: 'lab_door',
    label: 'Laboratory door',
    prompt: 'Use the card reader',
    tx: 19,
    ty: 6,
    w: 1,
    h: 1,
    texture: 'door_v',
    solid: true,
    interaction: {
      kind: 'door',
      doorId: 'lab_door',
      requiresItem: 'adrian_keycard',
      lockedDialogue: 'lab_door_locked',
      unlockDialogue: 'lab_door_unlock',
    },
  },

  // ---------------- Laboratory (Chapter 1) ----------------
  {
    id: 'lab_ws',
    label: 'Laboratory Workstation 12',
    prompt: 'Use laboratory workstation',
    tx: 31,
    ty: 2,
    w: 3,
    h: 2,
    texture: 'workstation_lab',
    solid: true,
    interaction: { kind: 'computer', computerId: 'lab_ws' },
  },
  {
    id: 'lab_rack',
    label: 'Server rack',
    prompt: 'Inspect server rack',
    tx: 37,
    ty: 1,
    w: 2,
    h: 3,
    texture: 'rack',
    solid: true,
    interaction: dlg('lab_rack'),
  },
  {
    id: 'note_dotfiles',
    label: 'Sticky note',
    prompt: 'Read sticky note',
    tx: 36,
    ty: 2,
    w: 1,
    h: 1,
    texture: 'note',
    solid: false,
    interaction: dlg('sticky_dotfiles'),
  },
  {
    id: 'whiteboard',
    label: 'Whiteboard',
    prompt: 'Read whiteboard',
    tx: 22,
    ty: 0,
    w: 4,
    h: 1,
    texture: 'whiteboard',
    solid: false,
    interaction: dlg('whiteboard'),
  },
  {
    id: 'bench1',
    label: 'Lab bench',
    prompt: 'Inspect lab bench',
    tx: 23,
    ty: 5,
    w: 4,
    h: 2,
    texture: 'bench',
    solid: true,
    interaction: dlg('lab_bench'),
  },
  {
    id: 'note_b64',
    label: 'Sticky note',
    prompt: 'Read sticky note',
    tx: 24,
    ty: 4,
    w: 1,
    h: 1,
    texture: 'note',
    solid: false,
    interaction: dlg('sticky_b64'),
  },
  {
    id: 'bench2',
    label: 'Lab bench',
    prompt: 'Inspect lab bench',
    tx: 33,
    ty: 7,
    w: 4,
    h: 2,
    texture: 'bench',
    solid: true,
    interaction: dlg('lab_bench'),
  },
  {
    id: 'lina',
    label: 'Dr. Lina Hartono',
    prompt: 'Talk to Dr. Hartono',
    tx: 27,
    ty: 9,
    w: 1,
    h: 1,
    texture: 'npc_lina',
    solid: true,
    npc: { palette: 'lina' },
    interaction: dlg('lina'),
  },
  {
    id: 'archive_door',
    label: 'Archive door',
    prompt: 'Inspect archive door',
    tx: 29,
    ty: 12,
    w: 1,
    h: 1,
    texture: 'door_h',
    solid: true,
    interaction: { kind: 'door', doorId: 'archive_door', lockedDialogue: 'archive_door_locked' },
  },

  // ---------------- Archive Room ----------------
  {
    id: 'shelf_a',
    label: 'Archive shelf',
    prompt: 'Inspect shelf',
    tx: 22,
    ty: 15,
    w: 6,
    h: 1,
    texture: 'shelf',
    solid: true,
    interaction: dlg('archive_empty_shelf'),
  },
  {
    id: 'shelf_b',
    label: 'Archive shelf',
    prompt: 'Inspect shelf',
    tx: 22,
    ty: 18,
    w: 6,
    h: 1,
    texture: 'shelf',
    solid: true,
    interaction: dlg('archive_shelf'),
  },
  {
    id: 'shelf_c',
    label: 'Archive shelf',
    prompt: 'Inspect shelf',
    tx: 32,
    ty: 15,
    w: 6,
    h: 1,
    texture: 'shelf',
    solid: true,
    interaction: dlg('archive_empty_shelf'),
  },
  {
    id: 'shelf_d',
    label: 'Archive shelf',
    prompt: 'Inspect shelf',
    tx: 32,
    ty: 18,
    w: 6,
    h: 1,
    texture: 'shelf',
    solid: true,
    interaction: dlg('archive_empty_shelf'),
  },
  {
    id: 'archive_terminal',
    label: 'Archive Workstation 03',
    prompt: 'Use archive workstation',
    tx: 28,
    ty: 20,
    w: 3,
    h: 2,
    texture: 'workstation_alert',
    solid: true,
    interaction: { kind: 'computer', computerId: 'archive_ws' },
  },

  // ---------------- IT Administration Room (Chapter 2 reward) ----------------
  {
    id: 'it_door',
    label: 'IT Administration door',
    prompt: 'Inspect IT Administration door',
    tx: 40,
    ty: 18,
    w: 1,
    h: 1,
    texture: 'door_v',
    solid: true,
    interaction: { kind: 'door', doorId: 'it_door', lockedDialogue: 'it_door_locked' },
  },
  {
    id: 'it_ws',
    label: 'IT Administration Console',
    prompt: 'Use the IT console',
    tx: 49,
    ty: 19,
    w: 3,
    h: 2,
    texture: 'workstation_adrian',
    solid: true,
    interaction: { kind: 'computer', computerId: 'it_ws' },
  },

  // ---------------- Network Operation Center (Chapter 4) ----------------
  {
    id: 'noc_door',
    label: 'Pintu Network Operation Center',
    prompt: 'Periksa pintu NOC',
    tx: 50,
    ty: 12,
    w: 1,
    h: 1,
    texture: 'door_h',
    solid: true,
    interaction: { kind: 'door', doorId: 'noc_door', lockedDialogue: 'noc_door_locked' },
  },
  {
    id: 'noc_terminal',
    label: 'Konsol NOC',
    prompt: 'Gunakan Konsol NOC',
    tx: 49,
    ty: 4,
    w: 3,
    h: 2,
    texture: 'workstation_lab',
    solid: true,
    interaction: { kind: 'computer', computerId: 'noc_ws' },
  },
  {
    id: 'noc_sentinel',
    label: 'Security Drone NOC',
    prompt: 'Hadapi Security Drone',
    tx: 55,
    ty: 6,
    w: 1,
    h: 1,
    texture: 'rack_s',
    solid: true,
    interaction: dlg('combat_noc_drone'),
  },

  // ---------------- Root Core Facility (Chapter 5 & Final Boss) ----------------
  {
    id: 'core_door',
    label: 'Pintu Fasilitas Server Utama',
    prompt: 'Periksa pintu Root Core',
    tx: 60,
    ty: 6,
    w: 1,
    h: 1,
    texture: 'door_v',
    solid: true,
    interaction: { kind: 'door', doorId: 'core_door', lockedDialogue: 'core_door_locked' },
  },
  {
    id: 'core_ws',
    label: 'Terminal Analisis Root Core',
    prompt: 'Gunakan Terminal Root Core',
    tx: 64,
    ty: 3,
    w: 3,
    h: 2,
    texture: 'workstation_adrian',
    solid: true,
    interaction: { kind: 'computer', computerId: 'core_ws' },
  },
  {
    id: 'core_medkit',
    label: 'Stasiun Pemulihan Medis',
    prompt: 'Pulihkan HP Analis',
    tx: 62,
    ty: 13,
    w: 1,
    h: 1,
    texture: 'coffee',
    solid: true,
    interaction: dlg('medkit_station'),
  },
  {
    id: 'core_guardian',
    label: 'Firewall Sentinel',
    prompt: 'Hadapi Firewall Sentinel',
    tx: 70,
    ty: 8,
    w: 1,
    h: 1,
    texture: 'rack_s',
    solid: true,
    interaction: dlg('combat_core_guardian'),
  },
  {
    id: 'nexus_boss_altar',
    label: 'Inti Sistem NEXUS',
    prompt: 'Masuk Arena Inti NEXUS',
    tx: 75,
    ty: 7,
    w: 3,
    h: 2,
    texture: 'workstation_alert',
    solid: true,
    interaction: dlg('nexus_boss_entry'),
  },

  // ---------------- Secret Room (Proyek Lazarus) ----------------
  {
    id: 'secret_door',
    label: 'Pintu Ruang Rahasia',
    prompt: 'Periksa pintu rahasia',
    tx: 60,
    ty: 21,
    w: 1,
    h: 1,
    texture: 'door_v',
    solid: true,
    interaction: { kind: 'door', doorId: 'secret_door', lockedDialogue: 'secret_door_locked' },
  },
  {
    id: 'secret_ledger_desk',
    label: 'Brankas Proyek Lazarus',
    prompt: 'Periksa Brankas Rahasia',
    tx: 70,
    ty: 20,
    w: 3,
    h: 2,
    texture: 'workstation_lab',
    solid: true,
    interaction: dlg('secret_room_ledger'),
  },
];

const decor = (id: string, tx: number, ty: number, w: number, h: number, texture: string, solid: boolean): WorldObjectDef => ({
  id, label: '', prompt: '', tx, ty, w, h, texture, solid,
});

/** Non-interactive set dressing. Kept off the rows/columns the main routes use. */
export const DECOR: WorldObjectDef[] = [
  // office
  decor('ws_o1', 6, 0, 3, 1, 'wallscreen', false),
  decor('ws_o2', 15, 0, 3, 1, 'wallscreen', false),
  decor('rack_o1', 1, 16, 1, 2, 'rack_s', true),
  decor('rack_o2', 1, 18, 1, 2, 'rack_s', true),
  decor('crate_o1', 18, 14, 1, 1, 'crate', true),
  decor('crate_o2', 18, 15, 1, 1, 'crate', true),
  decor('crate_o3', 18, 16, 1, 1, 'crate', true),
  // lab
  decor('ws_l1', 28, 0, 3, 1, 'wallscreen', false),
  decor('ws_l2', 33, 0, 3, 1, 'wallscreen', false),
  decor('plant_l1', 20, 1, 1, 1, 'plant', true),
  decor('crate_l1', 21, 10, 1, 1, 'crate', true),
  decor('crate_l2', 22, 10, 1, 1, 'crate', true),
  decor('rack_l1', 39, 5, 1, 2, 'rack_s', true),
  decor('rack_l2', 39, 7, 1, 2, 'rack_s', true),
  // archive
  decor('ws_a1', 23, 12, 3, 1, 'wallscreen', false),
  decor('ws_a2', 34, 12, 3, 1, 'wallscreen', false),
  decor('plant_a1', 20, 13, 1, 1, 'plant', true),
  decor('plant_a2', 39, 13, 1, 1, 'plant', true),
  decor('crate_a1', 21, 22, 1, 1, 'crate', true),
  decor('crate_a2', 22, 22, 1, 1, 'crate', true),
  decor('crate_a3', 38, 22, 1, 1, 'crate', true),
  decor('rack_a1', 39, 20, 1, 2, 'rack_s', true),
  // IT administration room
  decor('ws_i1', 44, 12, 3, 1, 'wallscreen', false),
  decor('ws_i2', 52, 12, 3, 1, 'wallscreen', false),
  decor('rack_i1', 54, 14, 2, 3, 'rack', true),
  decor('rack_i2', 57, 14, 2, 3, 'rack', true),
  decor('rack_i3', 42, 14, 1, 2, 'rack_s', true),
  decor('plant_i1', 41, 13, 1, 1, 'plant', true),
  decor('plant_i2', 59, 22, 1, 1, 'plant', true),
  decor('crate_i1', 57, 21, 1, 1, 'crate', true),
  decor('crate_i2', 58, 21, 1, 1, 'crate', true),
  // network operation center
  decor('ws_n1', 44, 0, 3, 1, 'wallscreen', false),
  decor('ws_n2', 53, 0, 3, 1, 'wallscreen', false),
  decor('rack_n1', 42, 2, 2, 3, 'rack', true),
  decor('rack_n2', 57, 2, 2, 3, 'rack', true),
  decor('rack_n3', 42, 7, 1, 2, 'rack_s', true),
  decor('plant_n1', 41, 1, 1, 1, 'plant', true),
  decor('plant_n2', 59, 10, 1, 1, 'plant', true),
  decor('crate_n1', 58, 9, 1, 1, 'crate', true),
];

export const WORLD_OBJECTS: WorldObjectDef[] = [...INTERACTIVE, ...DECOR];
