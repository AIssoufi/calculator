/** Texts of the history that the page shows before the code of the history loads. */
export interface HistoryTexts {
  /** Name of the history: heading of the panel and of the sheet, and name of their button. */
  label: string;
  /** Tooltip of that button, which names its shortcut, H, as the Main mockup writes it. */
  buttonTitle: string;
  /** Text of the chip under the result, which is also its name (WCAG 2.5.3). */
  addNote: string;
  /** Toast once a row is deleted, with `undo`. */
  deletedToast: string;
  /** Toast once the whole history is deleted, with `undo`. */
  clearedToast: string;
  /** Action of these two toasts, which puts back the rows. */
  undo: string;
  /** Toast once a note is saved, unless it was emptied (`HistRow`). */
  noteSavedToast: string;
  /** Toast once the code of the history fails to load, offline or after a deploy. */
  unavailableToast: string;
}

/** Texts of the history in French. */
export const HISTORY_TEXTS: Readonly<HistoryTexts> = Object.freeze({
  label: 'Historique',
  buttonTitle: 'Historique  H',
  addNote: 'Ajouter une note',
  deletedToast: 'Calcul supprimé',
  clearedToast: 'Historique effacé',
  undo: 'Annuler',
  noteSavedToast: 'Note enregistrée',
  unavailableToast: 'Historique indisponible'
});
