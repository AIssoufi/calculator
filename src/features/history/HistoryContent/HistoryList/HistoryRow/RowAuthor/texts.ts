import type { TextsByLanguage } from '../../../../../language/language';

/** Texts of the name of the author of a calculation of a shared session. */
export interface RowAuthorTexts {
  /** Name that a row of the history gives to a calculation of the person of this browser. */
  self: string;
  /**
   * What a row of the history writes before the initial of another participant whose first name the
   * page no longer knows, after a reload or once the session ended (écart #269): « Participant S ».
   */
  unnamedPrefix: string;
}

/** Texts of the name of the author: « Vous » and « Participant » in French, `You` in English. */
export const ROW_AUTHOR_TEXTS: TextsByLanguage<RowAuthorTexts> = Object.freeze({
  fr: {
    self: 'Vous',
    unnamedPrefix: 'Participant '
  },
  en: {
    self: 'You',
    unnamedPrefix: 'Participant '
  }
});
