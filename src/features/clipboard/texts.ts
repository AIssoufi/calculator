/** Texts of the copies. */
export interface ClipboardTexts {
  /** Toast once a result or a text is copied, from a row of the history or from the screen. */
  copiedToast: string;
  /** Toast once the browser refused to copy a text. */
  copyFailedToast: string;
}

/** Texts of the copies in French. */
export const CLIPBOARD_TEXTS: Readonly<ClipboardTexts> = Object.freeze({
  copiedToast: 'Copié',
  copyFailedToast: 'Copie impossible'
});
