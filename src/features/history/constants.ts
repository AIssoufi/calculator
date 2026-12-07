/** Most entries the local history keeps; past it, the oldest unpinned ones go first (0018). */
export const MAX_HISTORY_ENTRIES = 500;

/** Most characters of a note (M5 in `REPONSES.md`, `maxlength="60"` of the HistRow mockup). */
export const MAX_NOTE_LENGTH = 60;

/** Key of the local storage under which the history is kept. */
export const HISTORY_STORAGE_KEY = 'calculator.history';

/** Version of the format of the history in the local storage. */
export const HISTORY_STORAGE_VERSION = 1;

/** Milliseconds in a day. */
export const DAY_MS = 24 * 60 * 60 * 1000;

/** Days a deletion mark is kept before it is purged, as the server does (0018). */
export const DELETION_MARK_LIFETIME_DAYS = 30;

/** Milliseconds a deletion mark is kept before it is purged. */
export const DELETION_MARK_LIFETIME_MS = DELETION_MARK_LIFETIME_DAYS * DAY_MS;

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

/** Digits of the hours and minutes of a time, as in `09:05`. */
export const TIME_PART_LENGTH = 2;

/** Separator of the hours and minutes of a time. */
export const TIME_SEPARATOR = ':';

/** Separator of the parts of a day key, as in `2026-12-07`. */
export const DAY_KEY_SEPARATOR = '-';

/** Digits of the year of a day key. */
export const DAY_KEY_YEAR_LENGTH = 4;
