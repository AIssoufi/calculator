import type { KeyId } from '../../../calculator/types';
import type { Participant } from '../../types';

/** A calculation of the demonstration, as its history writes it. */
export interface DemoRecord {
  /** The calculation, without its `=`. */
  expression: string;
  /** Its result. */
  result: string;
  /** The invented time at which it was made. */
  time: string;
}

/** One of the moments of the demonstration, which the visitor goes through with « Suivant ». */
export interface DemoMoment {
  /** The sentence that tells it, which screen readers announce. */
  sentence: string;
  /** The keys pressed during the moment, in order. None when nothing plays. */
  keys: readonly KeyId[];
  /** Who presses them, or `null` when nothing plays. */
  author: Participant | null;
  /** The calculation that the moment adds to the history once it is played, if any. */
  record: DemoRecord | null;
}

/** Where the demonstration is. */
export interface DemoPosition {
  /** Index of the moment, from 0. */
  momentIndex: number;
  /**
   * Step of the moment. 0 before anything moves; then, for each key, one step while the cursor goes
   * to the key and one once it is pressed.
   */
  step: number;
}

/** A calculation of the demonstration with the person who made it. */
export interface DemoHistoryEntry extends DemoRecord {
  /** Who pressed `=`. */
  author: Participant;
}
