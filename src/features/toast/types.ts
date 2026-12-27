import type { UnknownAction } from '@reduxjs/toolkit';

import type { Language } from '../language/types';

/**
 * Tone of a toast: its icon, `check` in `neon-lime` or `circle-alert` in `neon-red` (`Toast`
 * guideline), or no icon for `neutral`, which says neither a success nor a failure (Demo mockup of
 * #414).
 */
export type ToastTone = 'success' | 'error' | 'neutral';

/**
 * The button of a toast (`Toast` guideline: one action at most), which keeps the toast `dur-undo`.
 */
export interface ToastAction {
  /** Text of the button, such as « Annuler ». */
  label: string;
  /** Action of the store that a press of the button dispatches, such as the undo of a deletion. */
  dispatched: UnknownAction;
}

/** A short confirmation, shown where the Toast guideline places it for each window (Toast.css). */
export interface ShownToast {
  /** Number of the toast, which tells it from the one it replaces. */
  id: number;
  /** Text of the toast, short and on one line, without a final period, such as « Copié ». */
  message: string;
  /** Tone of the toast. */
  tone: ToastTone;
  /**
   * Button of the toast, such as « Annuler » after a deletion or « Recharger » when the history does
   * not load, or `null` for a toast without one.
   */
  action: ToastAction | null;
  /**
   * Language of the text and of the button, for a toast that is not in the language of the page,
   * such as "English unavailable" on a page in French: screen readers pronounce it so.
   */
  lang?: Language;
}
