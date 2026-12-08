import type { CalculatorSliceState } from '../../calculator/calculatorSlice';
import { replayCalculation, type ReplayedTerm } from '../../calculator/replay';
import type { RecordedCalculation } from '../../history/types';
import { cleanNote } from '../../history/utils/entries';
import { getRecordedCalculation } from '../../history/utils/recording';
import { LINK_PARAMS } from '../constants';
import { formatCalculationCode, parseCalculationCode } from './calculationCode';
import {
  BIDI_CONTROL_PATTERN,
  ESCAPED_PERCENT_CODE,
  PERCENT_CODE,
  SPACE_RUN_PATTERN
} from './constants';

/** A calculation that a shared link carries, once the engine replayed it. */
export interface SharedCalculation {
  /** What the calculator shows: the replayed engine, and the expression that ends with `=`. */
  calculator: CalculatorSliceState;
  /**
   * What « Garder dans mon historique » adds: the terms, the result with its full value and its
   * rounded mark, and the note, cleaned.
   */
  recorded: RecordedCalculation & Required<Pick<RecordedCalculation, 'note'>>;
}

/** Parameters of {@link createSharedSearch}. */
interface CreateSharedSearchParams {
  /** Terms of the calculation, without its `=`; none gives no link. */
  terms?: readonly ReplayedTerm[];
  /** Note of the calculation; none by default. */
  note?: string;
}

/**
 * The parts of `window.location` that {@link removeSharedLinkParams} reads, written out rather than
 * picked from `Location`, so that the Worker, which has no DOM, can import this module.
 */
interface SharedLinkLocation {
  /** Address of the page. */
  href: string;
}

/** The parts of `window.history` that {@link removeSharedLinkParams} uses, as `History` has them. */
interface SharedLinkHistory {
  /** State of the current entry. */
  state: unknown;
  /** Replaces the current entry with another address. */
  replaceState(data: unknown, unused: string, url?: string | URL | null): void;
}

/** Parameters of {@link removeSharedLinkParams}. */
interface RemoveSharedLinkParamsParams {
  /** Location of the page, whose address holds the parameters. */
  location: SharedLinkLocation;
  /** History of the page, whose current entry takes the address without them. */
  history: SharedLinkHistory;
}

/**
 * Cleans the note of a shared link as the field of a note would: no change of direction, each run
 * of spaces, line breaks or control characters as one space, then trimmed and cut to 60
 * characters.
 *
 * @param note - Value of `n`, decoded; any other value gives no note.
 * @returns The note, `''` for none.
 * @example cleanSharedNote('TVA\nfacture  Dupont ') // 'TVA facture Dupont'
 */
export const cleanSharedNote = (note: unknown): string => {
  if (typeof note !== 'string') {
    return '';
  }

  return cleanNote(note.replace(BIDI_CONTROL_PATTERN, '').replace(SPACE_RUN_PATTERN, ' '));
};

/**
 * Reads the calculation of a shared link and replays it with the engine, which computes its result
 * again: a link carries no result, and any other parameter is ignored.
 *
 * @param search - Query of the address, such as `?c=1250x12%25&n=TVA+facture+Dupont`.
 * @returns The calculation, as the calculator shows it and as the history would add it; `null` when
 * `c` is missing or outside its grammar (see `calculationCode.ts`), or when the engine gives no
 * result, such as for a division by zero.
 * @example parseSharedLink('?c=1250x12%25') // { calculator: …, recorded: { result: '150', … } }
 */
export const parseSharedLink = (search: unknown): SharedCalculation | null => {
  if (typeof search !== 'string') {
    return null;
  }

  const params = new URLSearchParams(search);
  const terms = parseCalculationCode(params.get(LINK_PARAMS.calculation));
  const replayed = terms && replayCalculation(terms);

  if (!replayed) {
    return null;
  }

  const { engine, expression, typed } = replayed;
  const recorded = getRecordedCalculation({ before: typed, after: engine, expression });

  if (!recorded) {
    return null;
  }

  const note = cleanSharedNote(params.get(LINK_PARAMS.note));

  return { calculator: { engine, expression }, recorded: { ...recorded, note } };
};

/**
 * Writes the query of a shared link, which {@link parseSharedLink} reads back: `c` escapes only its
 * `%`, and `n`, left out without a note, is form-encoded, a space as `+`.
 *
 * @param params - The terms of the calculation and its note.
 * @returns The query, such as `?c=1250x12%25&n=TVA+facture+Dupont`; `null` when no link can carry
 * the calculation, without an operator or longer than 1,000 characters once written.
 * @example
 * createSharedSearch({ terms, note: 'TVA facture Dupont' }) // '?c=1250x12%25&n=TVA+facture+Dupont'
 */
export const createSharedSearch = ({ terms = [], note = '' }: CreateSharedSearchParams = {}):
  string | null => {
  const code = formatCalculationCode(terms);

  if (!parseCalculationCode(code)) {
    return null;
  }

  const escapedCode = code.replaceAll(PERCENT_CODE, ESCAPED_PERCENT_CODE);
  const calculation = `${LINK_PARAMS.calculation}=${escapedCode}`;
  const cleanedNote = cleanSharedNote(note);

  if (!cleanedNote) {
    return `?${calculation}`;
  }

  return `?${calculation}&${new URLSearchParams({ [LINK_PARAMS.note]: cleanedNote })}`;
};

/** Parameters of {@link createSharedLink}. */
interface CreateSharedLinkParams extends CreateSharedSearchParams {
  /** Result of the calculation, as the history keeps it, which the link must give back. */
  result?: string;
  /** Origin of the site, such as `https://calculator.issoufi.fr`. */
  origin: string;
}

/**
 * Writes the link of a calculation of the history, only when the calculator that opens it gives
 * back the same result. A number taken from a rounded result travels with its full value, so the
 * row « 0,333333333333 × 3 = 1 » gives back `1` (Q59), and with its rounded mark, so the row
 * « 1 234 567 890 123 456 + 1 » gives back an exact result (#182). A row kept before #149 holds
 * that number rounded to 12 digits alone, while the engine computed with its whole value: its link
 * would give « 0,999999999999 » to the one who receives it, so it has none (J116).
 *
 * @param params - The terms of the calculation, its result, its note and the origin of the site.
 * @returns The link, `''` when no link can carry the calculation, when its link would give another
 * result, or on an origin that is not one.
 * @example
 * createSharedLink({ terms, result: '150', note: 'TVA', origin: 'https://calculator.issoufi.fr' })
 * // 'https://calculator.issoufi.fr/?c=1250x12%25&n=TVA'
 */
export const createSharedLink = ({
  terms,
  result,
  note,
  origin
}: CreateSharedLinkParams): string => {
  const search = createSharedSearch({ terms, note });
  const replayedResult = search === null ? undefined : parseSharedLink(search)?.recorded.result;
  const givesResultBack = replayedResult !== undefined && replayedResult === result;

  if (!givesResultBack) {
    return '';
  }

  try {
    return new URL(search ?? '', origin).href;
  } catch {
    // An origin that is not one, `null` for a page opened from a file, gives no link.
    return '';
  }
};

/**
 * Takes the parameters of a shared link out of the address, without a new entry in the history of
 * the browser: a reload then opens an empty calculator, and the address copied from the bar holds
 * no calculation. The other parameters stay.
 *
 * @param params - The location and the history of the page.
 */
export const removeSharedLinkParams = ({ location, history }: RemoveSharedLinkParamsParams) => {
  const url = new URL(location.href);
  const hasLinkParams = Object.values(LINK_PARAMS).some(name => url.searchParams.has(name));

  if (!hasLinkParams) {
    return;
  }

  Object.values(LINK_PARAMS).forEach(name => url.searchParams.delete(name));
  history.replaceState(history.state, '', url);
};
