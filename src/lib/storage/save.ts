import type { GameState, JournalEntry, KeyAction, Settings } from '@/types';
import { ITEMS } from '@/data/items';
import { OBJECTIVES } from '@/data/objectives';
import { isValidDir, type VDir } from '@/virtual-os/filesystem/vfs';
import { DEFAULT_KEYS, DEFAULT_WEB_HISTORY, SAVE_SCHEMA, newGameState } from '@/lib/progression/state';

export interface SaveRecord {
  id: string;
  schema: number;
  savedAt: number;
  state: GameState;
  vfs: VDir;
  checksum: string;
}

/** FNV-1a: cheap corruption detector (not a security feature). */
export function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16);
}

export function buildRecord(id: string, state: GameState, vfs: VDir): SaveRecord {
  return {
    id,
    schema: SAVE_SCHEMA,
    savedAt: Date.now(),
    state,
    vfs,
    checksum: checksum(JSON.stringify({ state, vfs })),
  };
}

const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');
const isNum = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Validate + sanitise untrusted persisted state. Returns null if unusable. */
export function validateState(raw: unknown): GameState | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const p = r.player as Record<string, unknown> | undefined;
  if (!p || !isNum(p.x) || !isNum(p.y) || !isNum(p.hp) || !isNum(p.maxHp)) return null;
  if (!isNum(r.chapter) || r.chapter < 0 || r.chapter > 99) return null;
  if (
    !isStrArr(r.inventory) ||
    !isStrArr(r.storyFlags) ||
    !isStrArr(r.obtainedFlags) ||
    !isStrArr(r.completedChallenges) ||
    !isStrArr(r.unlockedDoors)
  )
    return null;
  const obj = r.objective as Record<string, unknown> | undefined;
  if (!obj || typeof obj.current !== 'string' || !isStrArr(obj.completed)) return null;
  if (!Array.isArray(r.journal)) return null;
  const journal: JournalEntry[] = [];
  for (const j of r.journal) {
    const e = j as Record<string, unknown>;
    if (typeof e?.id !== 'string' || typeof e.title !== 'string' || typeof e.text !== 'string') return null;
    journal.push({ id: e.id, title: e.title, text: e.text, chapter: isNum(e.chapter) ? e.chapter : 0, at: isNum(e.at) ? e.at : 0 });
  }
  const hints: Record<string, number> = {};
  if (typeof r.hintsUsed === 'object' && r.hintsUsed !== null) {
    for (const [k, v] of Object.entries(r.hintsUsed as Record<string, unknown>)) if (isNum(v) && v >= 0 && v <= 3) hints[k] = v;
  }
  const fresh = newGameState();
  let web: GameState['web'] = { cookies: {}, history: [...DEFAULT_WEB_HISTORY] };
  const w = r.web as { cookies?: unknown; history?: unknown } | undefined;
  if (w && typeof w === 'object') {
    const cookies: Record<string, string> = {};
    if (typeof w.cookies === 'object' && w.cookies !== null) {
      for (const [k, v] of Object.entries(w.cookies as Record<string, unknown>)) {
        if (typeof v === 'string' && /^[\w-]{1,40}$/.test(k) && v.length <= 200) cookies[k] = v;
      }
    }
    const history = Array.isArray(w.history) ? (w.history as unknown[]).filter((u): u is string => typeof u === 'string' && u.length < 300).slice(-50) : [...DEFAULT_WEB_HISTORY];
    web = { cookies, history };
  }
  return {
    chapter: r.chapter,
    player: {
      x: Math.max(0, p.x),
      y: Math.max(0, p.y),
      maxHp: Math.max(1, p.maxHp),
      hp: Math.min(Math.max(1, p.hp), Math.max(1, p.maxHp)),
    },
    inventory: r.inventory.filter((id) => id in ITEMS),
    journal,
    storyFlags: r.storyFlags,
    obtainedFlags: r.obtainedFlags,
    completedChallenges: r.completedChallenges,
    unlockedDoors: r.unlockedDoors,
    objective: {
      current: obj.current in OBJECTIVES ? obj.current : fresh.objective.current,
      completed: obj.completed,
    },
    hintsUsed: hints,
    web,
    achievements: isStrArr(r.achievements) ? r.achievements : [],
    damageTaken: isNum(r.damageTaken) ? r.damageTaken : 0,
    bossDefeated: typeof r.bossDefeated === 'boolean' ? r.bossDefeated : false,
    endingSeen: r.endingSeen === 'normal' || r.endingSeen === 'hidden' ? r.endingSeen : null,
    startedAt: isNum(r.startedAt) ? r.startedAt : Date.now(),
  };
}

/** Returns the record only if schema, structure and checksum all check out. */
export function validateRecord(raw: unknown): SaveRecord | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (r.schema !== SAVE_SCHEMA) return null; // future: migrate older schemas here
  if (typeof r.id !== 'string' || !isNum(r.savedAt) || typeof r.checksum !== 'string') return null;
  if (checksum(JSON.stringify({ state: r.state, vfs: r.vfs })) !== r.checksum) return null;
  const state = validateState(r.state);
  if (!state || !isValidDir(r.vfs)) return null;
  return { id: r.id, schema: SAVE_SCHEMA, savedAt: r.savedAt, state, vfs: r.vfs, checksum: r.checksum };
}

export function validateSettings(raw: unknown): Settings {
  const keys = { ...DEFAULT_KEYS };
  let sfxVolume = 0.65;
  let musicVolume = 0.4;
  let muted = false;
  let typewriter = true;
  let language: 'id' | 'en' = 'id';
  if (typeof raw === 'object' && raw !== null) {
    const r = raw as Record<string, unknown>;
    const k = r.keys as Record<string, unknown> | undefined;
    if (k) {
      (Object.keys(DEFAULT_KEYS) as KeyAction[]).forEach((a) => {
        if (typeof k[a] === 'string' && /^[A-Za-z0-9]{1,20}$/.test(k[a] as string)) keys[a] = k[a] as string;
      });
    }
    if (isNum(r.sfxVolume)) sfxVolume = Math.max(0, Math.min(1, r.sfxVolume));
    if (isNum(r.musicVolume)) musicVolume = Math.max(0, Math.min(1, r.musicVolume));
    if (typeof r.muted === 'boolean') muted = r.muted;
    if (typeof r.typewriter === 'boolean') typewriter = r.typewriter;
    if (r.language === 'id' || r.language === 'en') language = r.language;
  }
  return { keys, sfxVolume, musicVolume, muted, typewriter, language };
}
