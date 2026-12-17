/** Shared type definitions for NEXUS: The Last Protocol. */

export type ItemCategory = 'item' | 'evidence' | 'key';

export interface ItemDef {
  id: string;
  name: string;
  category: ItemCategory;
  description: string;
}

/** Condition evaluated against the game state. All specified fields must hold. */
export interface Cond {
  flag?: string;
  notFlag?: string;
  item?: string;
  notItem?: string;
  chapterMin?: number;
  doorUnlocked?: string;
  challengeDone?: string;
}

/** Idempotent state changes triggered by dialogue, challenges and triggers. */
export type Effect =
  | { type: 'item'; id: string }
  | { type: 'removeItem'; id: string }
  | { type: 'journal'; id: string; title: string; text: string }
  | { type: 'flag'; id: string }
  | { type: 'objective'; id: string }
  | { type: 'unlockDoor'; id: string }
  | { type: 'chapter'; value: number }
  | { type: 'toast'; text: string }
  | { type: 'heal'; amount: number }
  | { type: 'damage'; amount: number }
  | { type: 'achievement'; id: string }
  | { type: 'ending'; kind: 'normal' | 'hidden' }
  | { type: 'combat'; encounterId: string };

export interface DialogueChoice {
  text: string;
  next: string | null; // null ends the dialogue
  requires?: Cond;
  effects?: Effect[];
}

export interface DialogueNode {
  speaker: string; // 'You' / 'Narration' / NPC name
  text: string;
  next?: string | null; // used when no choices
  choices?: DialogueChoice[];
  effects?: Effect[]; // applied once when the node is shown
}

export interface DialogueDef {
  id: string;
  start: string;
  nodes: Record<string, DialogueNode>;
}

/** First variant whose `when` matches (or has no `when`) wins. */
export interface DialogueVariant {
  when?: Cond;
  dialogue: string;
}

export type Interaction =
  | { kind: 'dialogue'; variants: DialogueVariant[] }
  | { kind: 'computer'; computerId: string }
  | {
      kind: 'door';
      doorId: string;
      /** Item that opens the door when used. Absent = opens only via effects. */
      requiresItem?: string;
      lockedDialogue: string;
      unlockDialogue?: string;
    };

export type WorldTexture = string;

export interface WorldObjectDef {
  id: string;
  label: string; // shown in the prompt: "[E] <prompt>"
  prompt: string;
  tx: number;
  ty: number;
  w: number; // tiles
  h: number;
  texture: WorldTexture;
  solid: boolean;
  interaction?: Interaction;
  /** If set, the object is only present while the condition holds. */
  showWhen?: Cond;
  npc?: { palette: string };
}

export type AppId = 'terminal' | 'files' | 'editor' | 'flags' | 'browser' | 'email' | 'hex' | 'netmon';

export interface ComputerDef {
  id: string;
  name: string;
  hostname: string;
  user: string;
  home: string;
  startCwd: string;
  password?: string;
  passwordHint?: string;
  apps: AppId[];
  /** Applied the first time the player gets past the login screen. */
  onFirstLogin?: Effect[];
  theme: 'adrian' | 'lab' | 'archive' | 'it' | 'noc' | 'core';
}

/** Events produced by gameplay systems; consumed by the challenge engine. */
export type GameEvent =
  | { type: 'terminal'; computerId: string; command: string; args: string[]; stdout: string; ok: boolean }
  | { type: 'file-read'; path: string }
  | { type: 'file-inspect'; path: string } // details/metadata shown in the File Explorer
  | { type: 'web'; source: 'browser' | 'curl'; method: string; path: string; query: string; status: number; body: string }
  | { type: 'login'; computerId: string }
  | { type: 'combat-win'; encounterId: string }
  | { type: 'boss-win'; mode: 'normal' | 'rematch' };

export interface Trigger {
  id: string;
  test: (e: GameEvent) => boolean;
  effects: Effect[];
}

export type ChallengeCategory = 'tutorial' | 'crypto' | 'forensics' | 'web' | 'network' | 'reversing';

export type ChallengeCompletion =
  | { kind: 'flag'; flag: string }
  | { kind: 'event'; test: (e: GameEvent) => boolean };

export interface ChallengeDef {
  id: string;
  chapter: number;
  title: string;
  category: ChallengeCategory;
  optional: boolean;
  description: string;
  instructions: string[];
  /** Human-readable pointers to where the evidence lives. */
  evidence: string[];
  /** Direction -> Technique -> Detailed guidance. Never contains the flag. */
  hints: [string, string, string];
  completion: ChallengeCompletion;
  reward: Effect[];
  /** Challenge is hidden / unsubmittable until this holds. */
  unlock?: Cond;
}

export interface ObjectiveDef {
  id: string;
  text: string;
}

export type KeyAction = 'up' | 'down' | 'left' | 'right' | 'interact' | 'inventory' | 'journal';
export type KeyBindings = Record<KeyAction, string>; // KeyboardEvent.code values

export interface Settings {
  keys: KeyBindings;
  sfxVolume?: number; // 0..1
  musicVolume?: number; // 0..1
  muted?: boolean;
  typewriter?: boolean;
  language?: 'id' | 'en';
}

export interface JournalEntry {
  id: string;
  title: string;
  text: string;
  chapter: number;
  at: number;
}

export interface GameState {
  chapter: number; // 0 = prologue
  player: { x: number; y: number; hp: number; maxHp: number };
  inventory: string[];
  journal: JournalEntry[];
  storyFlags: string[];
  obtainedFlags: string[];
  completedChallenges: string[];
  unlockedDoors: string[];
  objective: { current: string; completed: string[] };
  hintsUsed: Record<string, number>;
  /** Browser state: cookie jar for nexus.local and visited URLs. */
  web: { cookies: Record<string, string>; history: string[] };
  achievements?: string[];
  damageTaken?: number;
  bossDefeated?: boolean;
  endingSeen?: 'normal' | 'hidden' | null;
  startedAt: number;
}
