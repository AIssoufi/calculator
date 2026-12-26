import { formatTerms } from '../../calculator/expression';
import { formatDisplayNumber } from '../../calculator/format';
import { DECIMAL_POINT, DISPLAY_MINUS_SIGN, MINUS_SIGN } from '../../calculator/constants';
import { NUMBER_FORMAT } from '../../calculator/texts';
import { getTexts } from '../../language/language';
import { COMBINING_MARKS_PATTERN, SPACES_PATTERN } from '../lazyConstants';
import type { HistoryEntry } from '../types';

/** Parameters of {@link filterEntries}. */
interface FilterEntriesParams {
  /** Entries to search. */
  entries: readonly HistoryEntry[];
  /** Text typed in the search field. */
  query: unknown;
}

/**
 * Brings a text to the form the search compares: lower case, without accents, spaces nor thousands
 * separators, with `.` for the decimal mark of the language of the app and `-` for a minus sign, so
 * that `1250` finds `1 250` in French and `1,250` in English, `12.5` finds `12,5` in French, and
 * `tva` finds `TVA`.
 *
 * @param text - Text to compare; any other value gives `''`.
 * @returns The text in its compared form.
 * @example normalizeSearchText('−1 250,75') // '-1250.75', as '−1,250.75' in English
 */
export const normalizeSearchText = (text: unknown): string => {
  if (typeof text !== 'string') {
    return '';
  }

  const { thousandsSeparator, decimalMark } = getTexts(NUMBER_FORMAT);

  return text
    .normalize('NFD')
    .replace(COMBINING_MARKS_PATTERN, '')
    .toLowerCase()
    .replace(SPACES_PATTERN, '')
    .replaceAll(thousandsSeparator, '')
    .replaceAll(decimalMark, DECIMAL_POINT)
    .replaceAll(DISPLAY_MINUS_SIGN, MINUS_SIGN);
};

/**
 * Gives the texts of an entry that the search reads, apart, so that the result and the note never
 * join into a number neither holds once the spaces are dropped: the calculation as the screen
 * writes it, then the note.
 *
 * @param entry - Entry of the history.
 * @returns The texts, such as `['1 250 × 12 % = 150', 'TVA facture Dupont']`.
 */
export const getSearchableFields = (entry: HistoryEntry): string[] => [
  `${formatTerms(entry.expression)} = ${formatDisplayNumber(entry.result)}`,
  entry.note
];

/**
 * Keeps the entries that the text typed in the search field finds, in a number of the
 * expression, the result or the note, whatever its spaces, decimal sign or accents.
 *
 * @returns The entries found, in their order; all of them for an empty or blank search.
 * @example filterEntries({ entries, query: '1250' }) // the entries with 1 250
 */
export const filterEntries = ({ entries, query }: FilterEntriesParams): readonly HistoryEntry[] => {
  const searched = normalizeSearchText(query);

  if (searched === '') {
    return entries;
  }

  return entries.filter(entry =>
    getSearchableFields(entry).some(field => normalizeSearchText(field).includes(searched))
  );
};
