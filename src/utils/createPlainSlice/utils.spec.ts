import { mergeState } from './utils';

/** State that the tests merge changes into. */
interface PanelState {
  isOpen: boolean;
  id: string | null;
  ratio: number;
  items: readonly string[];
}

/** A state of the tests, frozen so that a change to it throws. */
const STATE: PanelState = Object.freeze({ isOpen: true, id: 'a', ratio: 1, items: ['x'] });

describe('mergeState', () => {
  it('gives back the same state when every field already has its value', () => {
    expect(mergeState({ state: STATE, changes: { isOpen: true } })).toBe(STATE);
    expect(mergeState({ state: STATE, changes: { isOpen: true, id: 'a' } })).toBe(STATE);
    expect(mergeState({ state: STATE, changes: { items: STATE.items } })).toBe(STATE);
  });

  it('gives back the same state for no change', () => {
    expect(mergeState({ state: STATE, changes: {} })).toBe(STATE);
  });

  it('gives a new state with the changes, the others fields kept', () => {
    const next = mergeState({ state: STATE, changes: { id: 'b' } });

    expect(next).not.toBe(STATE);
    expect(next).toEqual({ isOpen: true, id: 'b', ratio: 1, items: ['x'] });
    expect(STATE.id).toBe('a');
  });

  it('changes the state when one field of several differs', () => {
    expect(mergeState({ state: STATE, changes: { isOpen: true, id: null } })).toEqual({
      ...STATE,
      id: null
    });
  });

  it('sees an equal but new list as a change, as an assignment to a draft does', () => {
    expect(mergeState({ state: STATE, changes: { items: ['x'] } })).not.toBe(STATE);
  });

  it('compares the values as Object.is does', () => {
    const notANumber: PanelState = { ...STATE, ratio: Number.NaN };
    const zero: PanelState = { ...STATE, ratio: 0 };

    expect(mergeState({ state: notANumber, changes: { ratio: Number.NaN } })).toBe(notANumber);
    expect(mergeState({ state: zero, changes: { ratio: -0 } })).not.toBe(zero);
  });

  it('keeps an undefined change as a field set to undefined', () => {
    const next = mergeState({ state: STATE, changes: { id: undefined } });

    expect(next).not.toBe(STATE);
    expect(next).toHaveProperty('id', undefined);
  });
});
