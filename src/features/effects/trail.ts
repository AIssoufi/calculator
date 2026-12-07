import { RESULT_CLASS, SCREEN_CLASS } from '../calculator/constants';
import { ENTRY_ROW_SELECTOR } from '../history/constants';
import type { EffectsRuntime, TrailDirection } from './types';
import { getRect, getTrailRowPoint, getTrailScreenPoint } from './utils/geometry';

/** What {@link playTrail} needs. */
interface PlayTrailParams {
  /** Identifier of the calculation whose row the trail flies to or from. */
  entryId: string;
  /** Way of the trail. */
  direction: TrailDirection;
  /** Engines of the page, and the tokens they read. */
  runtime: EffectsRuntime;
  /** Where to look for the row and the screen. @default document */
  root?: ParentNode;
}

/** Parameters of {@link findEntryRow}. */
interface FindEntryRowParams {
  /** Where to look for the row. */
  root: ParentNode;
  /** Identifier of the calculation of the row. */
  entryId: string;
}

/** Finds the row of the history that shows a calculation, compared as text, never as a selector. */
const findEntryRow = ({ root, entryId }: FindEntryRowParams): HTMLElement | null =>
  [...root.querySelectorAll<HTMLElement>(ENTRY_ROW_SELECTOR)].find(
    row => row.dataset.entryId === entryId
  ) ?? null;

/**
 * Plays the Envol of the design system (« Particules et mouvement »): points in an arc, in amber
 * from the screen to the new row of the history after `=`, or in cyan from a row back to the
 * result after « Réutiliser », as in the Main mockup. Nothing plays while the row is not on the
 * page, the panel closed or the sheet not open.
 */
export const playTrail = ({ entryId, direction, runtime, root = document }: PlayTrailParams) => {
  const isToHistory = direction === 'toHistory';
  const row = findEntryRow({ root, entryId });
  const screenSide = root.querySelector(`.${isToHistory ? SCREEN_CLASS : RESULT_CLASS}`);

  if (!row || !screenSide) {
    return;
  }

  const { tokens } = runtime;
  const rowPoint = getTrailRowPoint({ rect: getRect(row), tokens });
  const screenPoint = getTrailScreenPoint({ rect: getRect(screenSide), tokens });

  runtime.fx.trail(
    isToHistory
      ? { from: screenPoint, to: rowPoint, color: tokens.colors.amber }
      : { from: rowPoint, to: screenPoint, color: tokens.colors.cyan }
  );
};
