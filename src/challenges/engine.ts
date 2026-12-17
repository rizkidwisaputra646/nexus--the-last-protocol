import type { ChallengeDef, GameEvent } from '@/types';
import { ACHIEVEMENTS } from '@/data/achievements';
import { CHALLENGES, CHALLENGE_MAP } from '@/data/challenges';
import { TRIGGERS } from '@/data/triggers';
import { playSfx } from '@/lib/audio/soundEngine';
import {
  bumpHint,
  checkCond,
  gameStore,
  hasFlag,
  markChallengeDone,
  recordFlag,
  setFlag,
  unlockAchievement,
} from '@/lib/progression/state';
import { applyEffects } from '@/lib/progression/effects';
import { pushToast } from '@/lib/ui/uiStore';

/** Flags must look like NCS{...}. Anything else is a format error, not a wrong answer. */
export const FLAG_FORMAT = /^NCS\{[^{}\s]{1,80}\}$/;

export type SubmitResult =
  | { status: 'format'; message: string }
  | { status: 'incorrect'; message: string }
  | { status: 'duplicate'; message: string; challengeId: string }
  | { status: 'correct'; message: string; challengeId: string };

export function isAvailable(c: ChallengeDef): boolean {
  return checkCond(c.unlock);
}
export function isDone(id: string): boolean {
  return gameStore.get().completedChallenges.includes(id);
}

/** Challenges the player can currently see in the Flag Portal. */
export function visibleChallenges(): ChallengeDef[] {
  return CHALLENGES.filter((c) => isAvailable(c));
}

function evaluateAchievements(): void {
  const s = gameStore.get();
  for (const a of ACHIEVEMENTS) {
    if (!(s.achievements ?? []).includes(a.id) && a.test(s)) {
      if (unlockAchievement(a.id)) pushToast(`Pencapaian terbuka: ${a.title}`);
    }
  }
}

function complete(c: ChallengeDef): void {
  if (!markChallengeDone(c.id)) return;
  applyEffects(c.reward);
  playSfx('flag_ok');
  pushToast(c.optional ? `Tantangan opsional selesai: ${c.title}` : `Tantangan selesai: ${c.title}`);
  evaluateAchievements();
}

/**
 * Validate a submitted flag.
 * Wrong answers never reveal which flag is correct, and locked challenges
 * answer exactly like an unknown flag so nothing is leaked.
 */
export function submitFlag(raw: string): SubmitResult {
  const input = raw.trim();
  if (!FLAG_FORMAT.test(input)) {
    playSfx('flag_err');
    return { status: 'format', message: 'Format tidak valid. Flag harus berbentuk NCS{isi_flag}.' };
  }
  const match = CHALLENGES.find((c) => c.completion.kind === 'flag' && c.completion.flag === input && isAvailable(c));
  if (!match) {
    playSfx('flag_err');
    return { status: 'incorrect', message: 'Flag salah. Portal menolaknya.' };
  }
  if (isDone(match.id)) {
    return {
      status: 'duplicate',
      challengeId: match.id,
      message: `Already collected: "${match.title}". No additional reward.`,
    };
  }
  recordFlag(input);
  complete(match);
  return { status: 'correct', challengeId: match.id, message: `Flag accepted: "${match.title}" completed.` };
}

/** Reveal the next hint (cost: counted in hintsUsed, reserved for future scoring). */
export function requestHint(challengeId: string): { level: number; text: string } | null {
  const c = CHALLENGE_MAP[challengeId];
  if (!c || !isAvailable(c) || isDone(c.id)) return null;
  const used = gameStore.get().hintsUsed[c.id] ?? 0;
  if (used >= c.hints.length) return { level: used, text: c.hints[used - 1] };
  const level = bumpHint(c.id);
  return { level, text: c.hints[level - 1] };
}

export function revealedHints(challengeId: string): string[] {
  const c = CHALLENGE_MAP[challengeId];
  if (!c) return [];
  const used = gameStore.get().hintsUsed[c.id] ?? 0;
  return c.hints.slice(0, used);
}

/** Process a gameplay event: event-based challenges + one-shot triggers. */
export function processEvent(e: GameEvent): void {
  for (const c of CHALLENGES) {
    if (c.completion.kind === 'event' && !isDone(c.id) && isAvailable(c) && c.completion.test(e)) complete(c);
  }
  for (const t of TRIGGERS) {
    const key = `trg:${t.id}`;
    if (!hasFlag(key) && t.test(e)) {
      setFlag(key);
      applyEffects(t.effects);
    }
  }
}
