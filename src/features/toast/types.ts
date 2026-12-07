import type { UnknownAction } from '@reduxjs/toolkit';

/**
 * Tone of a toast: its icon, `check` in `neon-lime` or `alert` in `neon-red` (`Toast` guideline).
 */
export type ToastTone = 'success' | 'error';

/** A short confirmation shown at the bottom of the screen. */
export interface ShownToast {
  /** Number of the toast, which tells it from the one it replaces. */
  id: number;
  /** Text of the toast, short and on one line, without a final period, such as « Copié ». */
  message: string;
  /** Tone of the toast. */
  tone: ToastTone;
  /**
   * Action that « Annuler » dispatches, such as the undo of a deletion, or `null` for a toast
   * without « Annuler ».
   */
  undo: UnknownAction | null;
}
