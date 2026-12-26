import type { TextsByLanguage } from '../../language/language';

/** Texts of the note of the history about where the calculations stay (Main and MobileHistory). */
export interface AccountNoteTexts {
  /**
   * The first sentence of the footer of the history, before « Les calculs restent sur cet
   * appareil. », in a browser that refuses the local storage, where a sign-in cannot succeed (#323).
   * It stays beside the note, in the chunk of the history, out of the scripts of the first page.
   */
  noSync: string;
  /** What follows the « Se connecter » link of the visitor, to close the invitation. */
  signInEnd: string;
}

/** Texts of the note of the history, which tells where the calculations stay. */
export const ACCOUNT_NOTE_TEXTS: TextsByLanguage<AccountNoteTexts> = Object.freeze({
  fr: {
    noSync: 'Synchronisation impossible dans ce navigateur.',
    signInEnd: ' pour les retrouver partout.'
  },
  en: {
    noSync: 'This browser cannot sync.',
    signInEnd: ' to find them everywhere.'
  }
});
