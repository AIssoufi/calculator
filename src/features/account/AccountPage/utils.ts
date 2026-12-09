import { DELETION_CONFIRMATION_WORD, DISPLAY_NAME_MAX_LENGTH } from './constants';

/** The locale of the texts of the app, for the capitals of the confirmation. */
const LOCALE = 'fr';

/** Runs of spaces, tabs and line breaks, which a first name keeps as one space. */
const WHITESPACE_RUN = /\s+/g;

/** Parameters of {@link getDisplayNameChange}. */
interface GetDisplayNameChangeParams {
  /** What the field holds. */
  typed: string;
  /** The first name the Worker keeps now. */
  current: string;
}

/**
 * Cleans a first name as the Worker does: one space between the words, none around them, and
 * {@link DISPLAY_NAME_MAX_LENGTH} characters at most, an emoji counting as one.
 *
 * @param value - What the field holds.
 * @returns The cleaned first name, `''` when nothing but spaces was typed.
 * @example
 * cleanDisplayName('  Jean   Paul '); // 'Jean Paul'
 */
export const cleanDisplayName = (value: string) =>
  Array.from(value.replace(WHITESPACE_RUN, ' ').trim())
    .slice(0, DISPLAY_NAME_MAX_LENGTH)
    .join('')
    .trim();

/**
 * Tells which first name to send to the Worker once the field is left or submitted. A first name
 * left untouched sends nothing, even one longer than {@link DISPLAY_NAME_MAX_LENGTH} characters,
 * kept from before « Mon compte » took 30 at most (#310): only an edit cuts it.
 *
 * @param params - What the field holds, and the first name the Worker keeps.
 * @returns The cleaned first name, or `null` when it is empty or the same as the current one: the
 * field then shows the current one again.
 * @example
 * getDisplayNameChange({ typed: ' Grace ', current: 'Ada' }); // 'Grace'
 * getDisplayNameChange({ typed: '   ', current: 'Ada' }); // null
 */
export const getDisplayNameChange = ({ typed, current }: GetDisplayNameChangeParams) => {
  const isUntouched = typed === current;
  const cleaned = cleanDisplayName(typed);
  const isUnchanged = isUntouched || cleaned === '' || cleaned === current;

  return isUnchanged ? null : cleaned;
};

/**
 * Tells whether the confirmation of a deletion holds the word to type, whatever its capitals and
 * the spaces around it (Account mockup).
 *
 * @param typed - What the field « Confirmation » holds.
 * @returns Whether « Supprimer définitivement » may be pressed.
 * @example
 * isDeletionConfirmed(' supprimer '); // true
 */
export const isDeletionConfirmed = (typed: string) =>
  typed.trim().toLocaleUpperCase(LOCALE) === DELETION_CONFIRMATION_WORD;
