/** Texts that the toasts of several features share. */
export interface ToastTexts {
  /** Action of the toast of a part of the app that failed to load, which reloads the page. */
  reload: string;
}

/** Texts of the toasts in French. */
export const TOAST_TEXTS: Readonly<ToastTexts> = Object.freeze({ reload: 'Recharger' });
