import { DISPLAY_EQUALS_SIGN, ENGINE_NUMBER_PATTERN } from '../../calculator/constants';
import { formatTerms } from '../../calculator/expression';
import { formatCopiedNumber, formatFrenchNumber } from '../../calculator/format';
import type { HistoryTerm } from '../../history/types';
import {
  IMAGE_FILE_EXTENSION,
  IMAGE_FILE_PREFIX,
  IMAGE_FILE_RESULT_SEPARATOR,
  SHARE_TEXT_NOTE_SEPARATOR
} from './constants';
import { cleanSharedNote } from './link';

/** Parameters of {@link formatShareText}. */
export interface FormatShareTextParams {
  /** Terms of the calculation, without its `=`. @default [] */
  terms?: readonly HistoryTerm[];
  /** Result, as the engine writes it, such as `150`. @default '' */
  result?: unknown;
  /** Note of the calculation, cleaned as the link cleans it; left out when empty. @default '' */
  note?: unknown;
}

/**
 * Writes a calculation as « Copier en texte » copies it (answer to M6): the calculation as the
 * screen writes it, its result in French, then its note after a middle dot.
 *
 * @param params - The terms, the result and the note of the calculation.
 * @returns The text, `''` without a term or a result.
 * @example
 * formatShareText({ terms, result: '150', note: 'TVA facture Dupont' })
 * // '1 250 × 12 % = 150 · TVA facture Dupont'
 */
export const formatShareText = ({
  terms = [],
  result = '',
  note = ''
}: FormatShareTextParams = {}): string => {
  const shownResult = formatFrenchNumber(result);
  const hasCalculation = terms.length > 0 && shownResult !== '';

  if (!hasCalculation) {
    return '';
  }

  const calculation = `${formatTerms(terms)} ${DISPLAY_EQUALS_SIGN} ${shownResult}`;
  const cleanedNote = cleanSharedNote(note);

  return cleanedNote ? `${calculation}${SHARE_TEXT_NOTE_SEPARATOR}${cleanedNote}` : calculation;
};

/**
 * Names the downloaded image after its result, written as a spreadsheet reads it back (Q45), so
 * that the name holds no space: `calcul-150.png`, `calcul-1250,75.png`, `calcul--7,25.png`.
 *
 * @param result - Result, as the engine writes it; any other value, which could hold a character
 * a file name refuses, gives `calcul.png`.
 * @returns The name of the file.
 * @example getImageFileName('150') // 'calcul-150.png'
 */
export const getImageFileName = (result: unknown): string => {
  const isEngineNumber = typeof result === 'string' && ENGINE_NUMBER_PATTERN.test(result);
  const suffix = isEngineNumber
    ? `${IMAGE_FILE_RESULT_SEPARATOR}${formatCopiedNumber(result)}`
    : '';

  return `${IMAGE_FILE_PREFIX}${suffix}${IMAGE_FILE_EXTENSION}`;
};
