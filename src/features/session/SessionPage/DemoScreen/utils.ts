import calculatorReducer, { type CalculatorSliceState } from '../../../calculator/calculatorSlice';
import { canClearEntry } from '../../../calculator/engine';
import { getKeyAction } from '../../../calculator/keyIds';
import type { KeyId } from '../../../calculator/types';
import { NO_KEY_LIGHTS } from '../../client/constants';
import type { KeyLights } from '../../client/types';
import type { Participant } from '../../types';
import { getInitial } from '../../utils';
import {
  DEMO_MOMENTS,
  FIRST_POSITION,
  PAUSE_DELAY_MS,
  START_DELAY_MS,
  STEPS_PER_KEY,
  TRAVEL_DELAY_MS
} from './constants';
import type { DemoHistoryEntry, DemoMoment, DemoPosition } from './types';

/** The calculator of the demonstration before any key. */
const BLANK_STATE = calculatorReducer(undefined, { type: 'demo/started' });

/** A moment that says and plays nothing, for an index that the script does not hold. */
const NO_MOMENT: DemoMoment = Object.freeze({ sentence: '', keys: [], author: null, record: null });

/** Presses a key of the demonstration, as the real calculator would. */
const pressDemoKey = (state: CalculatorSliceState, keyId: KeyId): CalculatorSliceState =>
  calculatorReducer(state, getKeyAction({ keyId, canClearEntry: canClearEntry(state.engine) }));

/**
 * Gives a moment of the script.
 *
 * @param momentIndex - Index of the moment, from 0.
 * @returns The moment, or an empty one out of the script.
 */
export const getMoment = (momentIndex: number): DemoMoment =>
  DEMO_MOMENTS[momentIndex] ?? NO_MOMENT;

/**
 * Tells whether a moment is the last one, whose button is « Revoir ».
 *
 * @param momentIndex - Index of the moment, from 0.
 * @returns Whether no moment follows it.
 */
export const isLastMoment = (momentIndex: number): boolean =>
  momentIndex >= DEMO_MOMENTS.length - 1;

/**
 * Gives the step at which every key of a moment is pressed.
 *
 * @param momentIndex - Index of the moment, from 0.
 * @returns 0 for a moment that plays nothing.
 */
export const getLastStep = (momentIndex: number): number =>
  getMoment(momentIndex).keys.length * STEPS_PER_KEY;

/**
 * Gives where « Suivant » takes the demonstration: the start of the next moment, or of the first
 * one after the last.
 *
 * @param position - Where the demonstration is.
 * @returns Where it goes, whatever was still to play.
 */
export const getNextPosition = ({ momentIndex }: DemoPosition): DemoPosition =>
  isLastMoment(momentIndex) ? FIRST_POSITION : { momentIndex: momentIndex + 1, step: 0 };

/**
 * Gives how long a step lasts before the next one (rhythm of the decision of #414).
 *
 * @param step - Step of the moment.
 * @returns A time in milliseconds.
 */
export const getStepDelay = (step: number): number => {
  if (step === 0) {
    return START_DELAY_MS;
  }

  const isCursorOnItsWay = step % STEPS_PER_KEY === 1;

  return isCursorOnItsWay ? TRAVEL_DELAY_MS : PAUSE_DELAY_MS;
};

/**
 * Gives the keys of the moment that are pressed so far.
 *
 * @param position - Where the demonstration is.
 * @returns The keys, in order.
 */
export const getPressedKeys = ({ momentIndex, step }: DemoPosition): readonly KeyId[] =>
  getMoment(momentIndex).keys.slice(0, Math.floor(step / STEPS_PER_KEY));

/**
 * Gives the key that the cursor of the moment is on, or goes to.
 *
 * @param position - Where the demonstration is.
 * @returns The key, or `null` while nobody moves.
 */
export const getTargetKey = ({ momentIndex, step }: DemoPosition): KeyId | null =>
  getMoment(momentIndex).keys[Math.ceil(step / STEPS_PER_KEY) - 1] ?? null;

/**
 * Gives the calculator of the demonstration, computed by the reducer of the real one from the keys
 * of the earlier moments and those pressed so far, apart from the store.
 *
 * @param position - Where the demonstration is.
 * @returns The state of the calculator that the two people share.
 * @example
 * getDemoState({ momentIndex: 2, step: 0 }); // 84, the result of the moment before
 */
export const getDemoState = (position: DemoPosition): CalculatorSliceState => {
  const earlierKeys = DEMO_MOMENTS.slice(0, position.momentIndex).flatMap(({ keys }) => keys);

  return [...earlierKeys, ...getPressedKeys(position)].reduce(pressDemoKey, BLANK_STATE);
};

/**
 * Gives who pressed the last key.
 *
 * @param position - Where the demonstration is.
 * @returns The person, or `null` before any key.
 */
export const getLastAuthor = (position: DemoPosition): Participant | null => {
  const { author } = getMoment(position.momentIndex);
  const hasPressed = getPressedKeys(position).length > 0;

  if (author && hasPressed) {
    return author;
  }

  const earlierMoments = DEMO_MOMENTS.slice(0, position.momentIndex).reverse();

  return earlierMoments.find(moment => moment.author !== null)?.author ?? null;
};

/** Parameters of {@link getDemoLights}. */
interface GetDemoLightsParams {
  /** Where the demonstration is. */
  position: DemoPosition;
  /** Whether the lit key shows the initial of who pressed it, where no cursor names them. */
  showsInitial: boolean;
}

/**
 * Gives the key that the demonstration lights, as a real session lights those of the others: the
 * last one pressed in the moment, in the color of who pressed it. It stays lit until the next one,
 * also at the end of the moment, which says who pressed what without any motion.
 *
 * @returns One lit key, or none before the first key of the moment.
 */
export const getDemoLights = ({ position, showsInitial }: GetDemoLightsParams): KeyLights => {
  const { author } = getMoment(position.momentIndex);
  const key = getPressedKeys(position).at(-1);

  if (!author || !key) {
    return NO_KEY_LIGHTS;
  }

  const initial = showsInitial ? getInitial(author.name) : null;

  return { [key]: { type: 'peer', color: author.color, initial } };
};

/**
 * Gives the history of the demonstration: the calculations of the moments that are played to their
 * end.
 *
 * @param position - Where the demonstration is.
 * @returns The calculations, the newest first.
 */
export const getHistoryEntries = ({ momentIndex, step }: DemoPosition): DemoHistoryEntry[] =>
  DEMO_MOMENTS.flatMap(({ author, record }, index) => {
    const isPlayed = index < momentIndex || (index === momentIndex && step >= getLastStep(index));

    return isPlayed && author && record ? [{ ...record, author }] : [];
  }).reverse();
