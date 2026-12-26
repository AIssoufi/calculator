import type { TextsByLanguage } from '../../../../../language/language';

/** Texts of the field of the note of a row (`HistRow` mockup). */
export interface NoteEditorTexts {
  /** Label of the field, for screen readers only. */
  label: string;
  /** Example shown in the empty field. */
  placeholder: string;
  /** Button that saves the note. */
  save: string;
}

/** Texts of the field of the note: « Note du calcul », « Ex. TVA facture, courses… » and « OK ». */
export const NOTE_EDITOR_TEXTS: TextsByLanguage<NoteEditorTexts> = Object.freeze({
  fr: {
    label: 'Note du calcul',
    placeholder: 'Ex. TVA facture, courses…',
    save: 'OK'
  },
  en: {
    label: 'Calculation note',
    placeholder: 'E.g. invoice VAT, groceries…',
    save: 'OK'
  }
});
