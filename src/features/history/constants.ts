/** Most entries the local history keeps; past it, the oldest unpinned ones go first (0018). */
export const MAX_HISTORY_ENTRIES = 500;

/** Most characters of a note (M5 in `REPONSES.md`, `maxlength="60"` of the HistRow mockup). */
export const MAX_NOTE_LENGTH = 60;

/** Key of the local storage under which the history is kept. */
export const HISTORY_STORAGE_KEY = 'calculator.history';

/** Version of the format of the history in the local storage. */
export const HISTORY_STORAGE_VERSION = 1;

/**
 * Key of the local storage under which the state of the sync of the account history is kept, which
 * the main script reads to know whether the key of the history holds an account history.
 */
export const SYNC_STORAGE_KEY = 'calculator.historySync';

/** Milliseconds in a day. */
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Days a deletion mark is kept before it is purged, as the server does (0018). */
export const DELETION_MARK_LIFETIME_DAYS = 30;

/** Milliseconds a deletion mark is kept before it is purged. */
export const DELETION_MARK_LIFETIME_MS = DELETION_MARK_LIFETIME_DAYS * DAY_MS;

/**
 * Route of the sync of the history of an account (0018): `GET` gives the changes made since a
 * stamp, `POST` receives the changes of the browser.
 */
export const HISTORY_API_PATH = '/api/history';

/** Route that serves the history of the account as a CSV file (0018, R10). */
export const HISTORY_EXPORT_PATH = '/api/history/export';

/** Query parameter of `GET /api/history`: the last stamp the browser received. */
export const HISTORY_SINCE_PARAM = 'since';

/** Query parameter of the export: the time zone of the browser, such as `Europe/Paris`. */
export const HISTORY_TIME_ZONE_PARAM = 'tz';

/** The name of the file of the export, which the Worker gives and the page announces (Account). */
export const HISTORY_EXPORT_FILE_NAME = 'historique-calculatrice.csv';

/** Most changes one `POST /api/history` carries: the browser sends a longer queue in parts. */
export const MAX_CHANGES_PER_REQUEST = 100;

/** Hexadecimal digits of an identifier made without `crypto.randomUUID()`, in its five groups. */
export const UUID_GROUP_LENGTHS: readonly number[] = Object.freeze([8, 4, 4, 4, 12]);

/** Separator of the groups of an identifier. */
export const UUID_GROUP_SEPARATOR = '-';

/** Bytes of a version 4 UUID. */
export const UUID_BYTE_COUNT = 16;

/** Values a byte can take, from 0 to 255. */
export const BYTE_VALUE_COUNT = 256;

/** Index of the byte of a UUID that holds its version, in its high four bits. */
export const UUID_VERSION_BYTE = 6;

/** Index of the byte of a UUID that holds its variant, in its high two bits. */
export const UUID_VARIANT_BYTE = 8;

/** Bits of a byte kept under the version of a UUID. */
export const UUID_VERSION_MASK = 0x0f;

/** Version 4, random, in the high four bits of its byte. */
export const UUID_VERSION_4 = 0x40;

/** Bits of a byte kept under the variant of a UUID. */
export const UUID_VARIANT_MASK = 0x3f;

/** Variant of RFC 9562, `10` in the high two bits of its byte. */
export const UUID_VARIANT_RFC = 0x80;

/** Radix of the hexadecimal digits of an identifier. */
export const HEX_RADIX = 16;

/** Hexadecimal digits of a byte. */
export const HEX_DIGITS_PER_BYTE = 2;

/** Accents and other combining marks, which the search drops once the text is decomposed. */
export const COMBINING_MARKS_PATTERN = /\p{M}/gu;

/** Every space, the narrow no-break space of the thousands included, which the search drops. */
export const SPACES_PATTERN = /\s/g;

/** Heading of the group of the pinned entries, first in the list. */
export const PINNED_GROUP_LABEL = 'Épinglés';

/** Heading of the entries of the current day, in the time zone of the browser. */
export const TODAY_LABEL = "Aujourd'hui";

/** Heading of the entries of the day before. */
export const YESTERDAY_LABEL = 'Hier';

/** Identifier of the group of the pinned entries, which no day key can take. */
export const PINNED_GROUP_ID = 'pinned';

/** French abbreviations of the months, from January, as in « 3 déc. ». */
export const MONTH_ABBREVIATIONS: readonly string[] = Object.freeze([
  'janv.',
  'févr.',
  'mars',
  'avr.',
  'mai',
  'juin',
  'juil.',
  'août',
  'sept.',
  'oct.',
  'nov.',
  'déc.'
]);

/** Hours of a day: setting them on a date moves it to the midnight that starts the next day. */
export const HOURS_PER_DAY = 24;

/** Digits of the hours and minutes of a time, as in `09:05`. */
export const TIME_PART_LENGTH = 2;

/** Separator of the hours and minutes of a time. */
export const TIME_SEPARATOR = ':';

/** Separator of the parts of a day key, as in `2026-12-07`. */
export const DAY_KEY_SEPARATOR = '-';

/** Digits of the year of a day key. */
export const DAY_KEY_YEAR_LENGTH = 4;

/** Key of the local storage that keeps whether the panel of the history is open (J14). */
export const HISTORY_PANEL_STORAGE_KEY = 'calculator.historyPanel';

/** Value of {@link HISTORY_PANEL_STORAGE_KEY} once the user closed the panel. */
export const CLOSED_PANEL_VALUE = 'closed';

/** Value of {@link HISTORY_PANEL_STORAGE_KEY} once the user opened the panel again. */
export const OPEN_PANEL_VALUE = 'open';

/**
 * Media query of the layouts where the history is a panel beside the body: wider than `bp-wide`
 * and higher than `bp-short`, since the landscape layout leaves no room for it (journal J70).
 * Elsewhere it is a sheet (design system README, « Largeurs d'écran »).
 */
export const PANEL_LAYOUT_QUERY = '(width > 960px) and (height > 500px)';

/** Name of the history: heading of the panel and of the sheet, and name of their button. */
export const HISTORY_LABEL = 'Historique';

/** Toast once a row is deleted, with « Annuler » (J8). */
export const DELETED_TOAST = 'Calcul supprimé';

/** Toast once the whole history is deleted, with « Annuler ». */
export const CLEARED_TOAST = 'Historique effacé';

/** Action of the toasts {@link DELETED_TOAST} and {@link CLEARED_TOAST}, which puts back the rows. */
export const UNDO_LABEL = 'Annuler';

/** Toast once a note is saved, unless it was emptied (`HistRow`). */
export const NOTE_SAVED_TOAST = 'Note enregistrée';

/**
 * Toast once the content of the history or the sheet fails to load, offline or after a deploy,
 * with « Recharger » (answer to Q48).
 */
export const UNAVAILABLE_TOAST = 'Historique indisponible';

/** Action of the toast {@link UNAVAILABLE_TOAST}, which reloads the page. */
export const RELOAD_LABEL = 'Recharger';

/**
 * Rows of the history, found by the identifier of their calculation in `data-entry-id`: the list
 * gives one the focus, and the Envol effect flies to and from one.
 */
export const ENTRY_ROW_SELECTOR = '[data-entry-id]';

/** Class of the field of the note of a row. */
export const NOTE_FIELD_CLASS = 'note-editor__field';

/** Field of the note of a row, which takes the focus when the sheet opens on it. */
export const NOTE_FIELD_SELECTOR = `.${NOTE_FIELD_CLASS}`;

/** Class of the list of the history, which scrolls its rows. */
export const HISTORY_LIST_CLASS = 'history__list';

/** The list of the history, found by {@link HISTORY_LIST_CLASS}. */
export const HISTORY_LIST_SELECTOR = `.${HISTORY_LIST_CLASS}`;

/** Class of the sheet of the history, on a tablet or a phone. */
export const HISTORY_SHEET_CLASS = 'history-sheet';

/** The sheet of the history, found by {@link HISTORY_SHEET_CLASS}. */
export const HISTORY_SHEET_SELECTOR = `.${HISTORY_SHEET_CLASS}`;

/** Class of the panel of the history, beside the calculator wider than `bp-wide`. */
export const HISTORY_PANEL_CLASS = 'history-panel';

/**
 * The panel of the history, which gives the focus back to « Historique » when H closes it while it
 * holds the focus.
 */
export const HISTORY_PANEL_SELECTOR = `.${HISTORY_PANEL_CLASS}`;

/** Class of the button « Historique » of the header. */
export const HISTORY_BUTTON_CLASS = 'history-button';

/**
 * The button « Historique », which takes the focus back when the sheet closes and the element that
 * opened it is gone, such as the chip « Ajouter une note » once the note is saved.
 */
export const HISTORY_BUTTON_SELECTOR = `.${HISTORY_BUTTON_CLASS}`;

/**
 * `sticky-note`: the note of a calculation, in its row, in the chip under the result and on the card
 * of a shared calculation, drawn by a symbol of `index.html`.
 */
export const NOTE_ICON_SYMBOL = '#note-icon';

/**
 * Wait before `=` takes the focus after « Réutiliser »: the next task, once the page shows the
 * reused number and the sheet, closed, has given its focus back (journal J94).
 */
export const REUSE_FOCUS_DELAY_MS = 0;
