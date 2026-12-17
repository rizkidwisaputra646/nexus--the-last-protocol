import type { GameEvent } from '@/types';
import { processEvent } from '@/challenges/engine';

/** Single entry point for gameplay -> progression communication. */
export function emitGameEvent(e: GameEvent): void {
  processEvent(e);
}
