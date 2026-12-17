import type { Cond, GameState, JournalEntry, Settings, KeyBindings } from '@/types';
import { createStore } from '@/lib/utilities/store';

export const SAVE_SCHEMA = 1;

export const DEFAULT_KEYS: KeyBindings = {
  up: 'KeyW',
  down: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  interact: 'KeyE',
  inventory: 'KeyI',
  journal: 'KeyJ',
};

export const START_TILE = { x: 3, y: 21 };
export const TILE_SIZE = 32;

export const DEFAULT_WEB_HISTORY = ['http://nexus.local/api/status?debug=1', 'http://nexus.local/old-docs'];

export function newGameState(): GameState {
  return {
    chapter: 0,
    player: {
      x: START_TILE.x * TILE_SIZE + TILE_SIZE / 2,
      y: START_TILE.y * TILE_SIZE + TILE_SIZE / 2,
      hp: 100,
      maxHp: 100,
    },
    inventory: [],
    journal: [],
    storyFlags: [],
    obtainedFlags: [],
    completedChallenges: [],
    unlockedDoors: [],
    objective: { current: 'talk_staff', completed: [] },
    hintsUsed: {},
    web: { cookies: {}, history: [...DEFAULT_WEB_HISTORY] },
    achievements: [],
    damageTaken: 0,
    bossDefeated: false,
    endingSeen: null,
    startedAt: Date.now(),
  };
}

export const gameStore = createStore<GameState>(newGameState());
export const settingsStore = createStore<Settings>({
  keys: { ...DEFAULT_KEYS },
  sfxVolume: 0.65,
  musicVolume: 0.4,
  muted: false,
  typewriter: true,
  language: 'id',
});

// ---- queries ---------------------------------------------------------------
export const hasFlag = (id: string, s = gameStore.get()) => s.storyFlags.includes(id);
export const hasItem = (id: string, s = gameStore.get()) => s.inventory.includes(id);

export function checkCond(cond: Cond | undefined, s: GameState = gameStore.get()): boolean {
  if (!cond) return true;
  if (cond.flag && !s.storyFlags.includes(cond.flag)) return false;
  if (cond.notFlag && s.storyFlags.includes(cond.notFlag)) return false;
  if (cond.item && !s.inventory.includes(cond.item)) return false;
  if (cond.notItem && s.inventory.includes(cond.notItem)) return false;
  if (cond.chapterMin !== undefined && s.chapter < cond.chapterMin) return false;
  if (cond.doorUnlocked && !s.unlockedDoors.includes(cond.doorUnlocked)) return false;
  if (cond.challengeDone && !s.completedChallenges.includes(cond.challengeDone)) return false;
  return true;
}

// ---- mutators (each returns true when something actually changed) ------------
const update = (fn: (s: GameState) => GameState) => gameStore.set(fn);

export function addItem(id: string): boolean {
  if (hasItem(id)) return false;
  update((s) => ({ ...s, inventory: [...s.inventory, id] }));
  return true;
}
export function removeItem(id: string): boolean {
  if (!hasItem(id)) return false;
  update((s) => ({ ...s, inventory: s.inventory.filter((i) => i !== id) }));
  return true;
}
export function addJournal(entry: Omit<JournalEntry, 'chapter' | 'at'>): boolean {
  if (gameStore.get().journal.some((j) => j.id === entry.id)) return false;
  update((s) => ({ ...s, journal: [...s.journal, { ...entry, chapter: s.chapter, at: Date.now() }] }));
  return true;
}
export function setFlag(id: string): boolean {
  if (hasFlag(id)) return false;
  update((s) => ({ ...s, storyFlags: [...s.storyFlags, id] }));
  return true;
}
export function unlockDoor(id: string): boolean {
  if (gameStore.get().unlockedDoors.includes(id)) return false;
  update((s) => ({ ...s, unlockedDoors: [...s.unlockedDoors, id] }));
  return true;
}
export function setChapter(value: number): boolean {
  if (gameStore.get().chapter >= value) return false;
  update((s) => ({ ...s, chapter: value }));
  return true;
}
export function setObjective(id: string): boolean {
  const s = gameStore.get();
  if (s.objective.current === id || s.objective.completed.includes(id)) return false;
  update((st) => ({
    ...st,
    objective: { current: id, completed: [...st.objective.completed, st.objective.current] },
  }));
  return true;
}
export function markChallengeDone(id: string): boolean {
  if (gameStore.get().completedChallenges.includes(id)) return false;
  update((s) => ({ ...s, completedChallenges: [...s.completedChallenges, id] }));
  return true;
}
export function recordFlag(flag: string): boolean {
  if (gameStore.get().obtainedFlags.includes(flag)) return false;
  update((s) => ({ ...s, obtainedFlags: [...s.obtainedFlags, flag] }));
  return true;
}
export function bumpHint(challengeId: string): number {
  const used = (gameStore.get().hintsUsed[challengeId] ?? 0) + 1;
  update((s) => ({ ...s, hintsUsed: { ...s.hintsUsed, [challengeId]: used } }));
  return used;
}
export function setWebCookie(name: string, value: string) {
  update((s) => ({ ...s, web: { ...s.web, cookies: { ...s.web.cookies, [name]: value } } }));
}
export function deleteWebCookie(name: string) {
  update((s) => {
    const { [name]: _removed, ...rest } = s.web.cookies;
    void _removed;
    return { ...s, web: { ...s.web, cookies: rest } };
  });
}
export function pushWebHistory(url: string) {
  update((s) => {
    const h = s.web.history;
    if (h[h.length - 1] === url) return s;
    return { ...s, web: { ...s.web, history: [...h, url].slice(-50) } };
  });
}
/** Silent position update (does not need to wake the whole UI). */
export function setPlayerPosition(x: number, y: number) {
  const p = gameStore.get().player;
  if (Math.abs(p.x - x) < 0.5 && Math.abs(p.y - y) < 0.5) return;
  update((s) => ({ ...s, player: { ...s.player, x, y } }));
}
export function healPlayer(amount: number): boolean {
  const p = gameStore.get().player;
  if (p.hp >= p.maxHp) return false;
  update((s) => ({ ...s, player: { ...s.player, hp: Math.min(s.player.maxHp, s.player.hp + amount) } }));
  return true;
}
export function damagePlayer(amount: number): number {
  let nextHp = 0;
  update((s) => {
    nextHp = Math.max(0, s.player.hp - amount);
    return {
      ...s,
      player: { ...s.player, hp: nextHp },
      damageTaken: (s.damageTaken ?? 0) + amount,
    };
  });
  return nextHp;
}
export function resetPlayerHp() {
  update((s) => ({ ...s, player: { ...s.player, hp: s.player.maxHp } }));
}
export function unlockAchievement(id: string): boolean {
  const list = gameStore.get().achievements ?? [];
  if (list.includes(id)) return false;
  update((s) => ({ ...s, achievements: [...(s.achievements ?? []), id] }));
  return true;
}
export function setBossDefeated(val = true) {
  update((s) => ({ ...s, bossDefeated: val }));
}
export function setEndingSeen(kind: 'normal' | 'hidden') {
  update((s) => ({ ...s, endingSeen: kind }));
}
export function resetGame() {
  gameStore.set(newGameState());
}
