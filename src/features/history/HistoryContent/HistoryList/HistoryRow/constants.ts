/** Name and tooltip of each action of a row, in the order of the row (`HistRow`). */
export const ROW_ACTION_LABELS = Object.freeze({
  reuse: { name: 'Réutiliser le résultat', title: 'Réutiliser' },
  copy: { name: 'Copier le résultat', title: 'Copier' },
  pin: { name: 'Épingler', title: 'Épingler' },
  unpin: { name: 'Désépingler', title: 'Désépingler' },
  delete: { name: 'Supprimer le calcul', title: 'Supprimer' }
});

/** Sign written before the result of a row, as in « = 150 ». */
export const RESULT_PREFIX = '= ';

/** `corner-down-left`: reusing the result of a row. */
export const REUSE_ICON_PATH = 'M9 10 4 15 9 20M20 4v7a4 4 0 0 1-4 4H4';

/** `copy`: copying the result of a row. */
export const COPY_ICON_PATH =
  'M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2zM4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2';

/** `sticky-note`: the note of a row. */
export const NOTE_ICON_PATH =
  'M16 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8ZM15 3v4a2 2 0 0 0 2 2h4';

/** `pin`: pinning a row. */
export const PIN_ICON_PATH =
  'M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z';

/** `trash-2`: deleting a row. */
export const TRASH_ICON_PATH =
  'M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6';
