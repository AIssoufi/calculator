import type { TextsByLanguage } from '../../../../language/language';

/** Name and tooltip of an action of a row of the history. */
export interface RowActionTexts {
  /** Name of the action, its `aria-label`, which a screen reader reads. */
  name: string;
  /** Tooltip of the action, which shows under the pointer. */
  title: string;
}

/** Name and tooltip of each action of a row, in the order of the row (`HistRow`). */
export type HistoryRowTexts = Readonly<
  Record<'reuse' | 'copy' | 'note' | 'share' | 'pin' | 'unpin' | 'delete', RowActionTexts>
>;

/** Texts of the actions of a row of the history, « Réutiliser » to « Supprimer ». */
export const HISTORY_ROW_TEXTS: TextsByLanguage<HistoryRowTexts> = Object.freeze({
  fr: {
    reuse: { name: 'Réutiliser le résultat', title: 'Réutiliser' },
    copy: { name: 'Copier le résultat', title: 'Copier' },
    note: { name: 'Ajouter ou modifier la note', title: 'Note' },
    share: { name: 'Partager le calcul', title: 'Partager' },
    pin: { name: 'Épingler', title: 'Épingler' },
    unpin: { name: 'Désépingler', title: 'Désépingler' },
    delete: { name: 'Supprimer le calcul', title: 'Supprimer' }
  },
  en: {
    reuse: { name: 'Reuse the result', title: 'Reuse' },
    copy: { name: 'Copy the result', title: 'Copy' },
    note: { name: 'Add or edit the note', title: 'Note' },
    share: { name: 'Share the calculation', title: 'Share' },
    pin: { name: 'Pin', title: 'Pin' },
    unpin: { name: 'Unpin', title: 'Unpin' },
    delete: { name: 'Delete the calculation', title: 'Delete' }
  }
});
