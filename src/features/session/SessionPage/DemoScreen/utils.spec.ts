import { getDisplayValue } from '../../../calculator/engine';
import { getExpressionText } from '../../../calculator/expression';
import { DEMO_MOMENTS, FIRST_POSITION, HYPATIE, PYTHAGORE } from './constants';
import {
  getDemoLights,
  getDemoState,
  getHistoryEntries,
  getLastAuthor,
  getLastStep,
  getMoment,
  getNextPosition,
  getPressedKeys,
  getStepDelay,
  getTargetKey,
  isLastMoment
} from './utils';

/** An index after the last moment. */
const OUT_OF_SCRIPT = DEMO_MOMENTS.length;

/** What the screen reads at a position: the expression, its pending operator, then the number. */
const readScreen = (momentIndex: number, step: number) => {
  const { engine, expression } = getDemoState({ momentIndex, step });
  const { settled, pendingOperator } = getExpressionText(expression);

  return [settled, pendingOperator, getDisplayValue(engine)].filter(Boolean).join(' ');
};

/** What the screen reads after each key of a moment. */
const readFrames = (momentIndex: number) =>
  getMoment(momentIndex).keys.map((_, index) => readScreen(momentIndex, (index + 1) * 2));

describe('getDemoState', () => {
  it('starts at 0 and shows each key of Pythagore, up to 84', () => {
    expect(readScreen(0, 0)).toBe('0');
    expect(readScreen(1, 0)).toBe('0');
    expect(readFrames(1)).toEqual(['4', '48', '48 + 48', '48 + 3', '48 + 36', '48 + 36 = 84']);
  });

  it('goes on from 84 with the keys of Hypatie, up to 21, which stays', () => {
    expect(readScreen(2, 0)).toBe('48 + 36 = 84');
    expect(readFrames(2)).toEqual(['84 ÷ 84', '84 ÷ 4', '84 ÷ 4 = 21']);
    expect(readScreen(3, 0)).toBe('84 ÷ 4 = 21');
  });

  it('changes nothing while the cursor is on its way to a key', () => {
    expect(readScreen(1, 1)).toBe('0');
    expect(readScreen(1, 3)).toBe('4');
  });

  it('finds the results that its history and its sentences give', () => {
    DEMO_MOMENTS.forEach(({ record, sentence }, index) => {
      if (record) {
        const { engine } = getDemoState({ momentIndex: index, step: getLastStep(index) });

        expect(getDisplayValue(engine)).toBe(record.result);
        expect(sentence).toContain(record.result);
      }
    });
  });
});

describe('the steps of a moment', () => {
  it('counts two steps for each key, none when nothing plays', () => {
    expect([0, 1, 2, 3, OUT_OF_SCRIPT].map(getLastStep)).toEqual([0, 12, 6, 0, 0]);
  });

  it('waits 700 ms, then gives each key 360 ms of travel and 300 ms of pause', () => {
    expect([0, 1, 2, 3, 4].map(getStepDelay)).toEqual([700, 360, 300, 360, 300]);
  });

  it('sends the cursor to a key one step before the key is pressed', () => {
    expect(getTargetKey({ momentIndex: 1, step: 0 })).toBeNull();
    expect(getTargetKey({ momentIndex: 1, step: 1 })).toBe('digit-4');
    expect(getPressedKeys({ momentIndex: 1, step: 1 })).toEqual([]);
    expect(getTargetKey({ momentIndex: 1, step: 2 })).toBe('digit-4');
    expect(getPressedKeys({ momentIndex: 1, step: 2 })).toEqual(['digit-4']);
    expect(getTargetKey({ momentIndex: 1, step: 3 })).toBe('digit-8');
    expect(getTargetKey({ momentIndex: 1, step: 12 })).toBe('equals');
  });

  it('targets no key when nothing plays or out of the script', () => {
    expect(getTargetKey({ momentIndex: 3, step: 0 })).toBeNull();
    expect(getTargetKey({ momentIndex: OUT_OF_SCRIPT, step: 4 })).toBeNull();
    expect(getPressedKeys({ momentIndex: OUT_OF_SCRIPT, step: 4 })).toEqual([]);
  });
});

describe('getNextPosition', () => {
  it('goes to the start of the next moment, even in the middle of one', () => {
    expect(getNextPosition({ momentIndex: 1, step: 5 })).toEqual({ momentIndex: 2, step: 0 });
  });

  it('goes back to the start from the last moment', () => {
    expect(isLastMoment(2)).toBe(false);
    expect(isLastMoment(3)).toBe(true);
    expect(getNextPosition({ momentIndex: 3, step: 0 })).toEqual(FIRST_POSITION);
    expect(getNextPosition({ momentIndex: OUT_OF_SCRIPT, step: 0 })).toEqual(FIRST_POSITION);
  });
});

describe('getLastAuthor', () => {
  it('names nobody before the first key is pressed', () => {
    expect(getLastAuthor({ momentIndex: 0, step: 0 })).toBeNull();
    expect(getLastAuthor({ momentIndex: 1, step: 1 })).toBeNull();
  });

  it('keeps the last author until somebody else presses a key', () => {
    expect(getLastAuthor({ momentIndex: 1, step: 2 })).toBe(PYTHAGORE);
    expect(getLastAuthor({ momentIndex: 2, step: 1 })).toBe(PYTHAGORE);
    expect(getLastAuthor({ momentIndex: 2, step: 2 })).toBe(HYPATIE);
    expect(getLastAuthor({ momentIndex: 3, step: 0 })).toBe(HYPATIE);
  });
});

describe('getDemoLights', () => {
  it('lights the last key pressed until the next one, and nothing before the first', () => {
    const readLitKeys = (momentIndex: number, step: number) =>
      Object.keys(getDemoLights({ position: { momentIndex, step }, showsInitial: false }));

    expect(readLitKeys(1, 0)).toEqual([]);
    expect(readLitKeys(1, 1)).toEqual([]);
    expect(readLitKeys(1, 2)).toEqual(['digit-4']);
    expect(readLitKeys(1, 3)).toEqual(['digit-4']);
    expect(readLitKeys(1, 4)).toEqual(['digit-8']);
    expect(readLitKeys(1, 12)).toEqual(['equals']);
    expect(readLitKeys(2, 0)).toEqual([]);
    expect(readLitKeys(OUT_OF_SCRIPT, 2)).toEqual([]);
  });

  it('gives the key the color of who pressed it, and their initial only where it shows', () => {
    const position = { momentIndex: 1, step: 2 };
    const { color } = PYTHAGORE;

    expect(getDemoLights({ position, showsInitial: true })).toEqual({
      'digit-4': { type: 'peer', color, initial: 'P' }
    });
    expect(getDemoLights({ position, showsInitial: false })).toEqual({
      'digit-4': { type: 'peer', color, initial: null }
    });
  });
});

describe('getHistoryEntries', () => {
  it('adds a calculation once its moment is played to the end, the newest first', () => {
    const readHistory = (momentIndex: number, step: number) =>
      getHistoryEntries({ momentIndex, step }).map(
        ({ author, expression, result }) => `${author.name} ${expression} = ${result}`
      );

    expect(readHistory(0, 0)).toEqual([]);
    expect(readHistory(1, 11)).toEqual([]);
    expect(readHistory(1, 12)).toEqual(['Pythagore 48 + 36 = 84']);
    expect(readHistory(2, 0)).toEqual(['Pythagore 48 + 36 = 84']);
    expect(readHistory(3, 0)).toEqual(['Hypatie 84 ÷ 4 = 21', 'Pythagore 48 + 36 = 84']);
  });
});
