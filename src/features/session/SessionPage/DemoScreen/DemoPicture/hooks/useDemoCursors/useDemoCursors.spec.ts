import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { HYPATIE, PYTHAGORE } from '../../../constants';
import type { DemoPosition } from '../../../types';
import { useDemoCursors } from './useDemoCursors';

/** A box of the page, for an element that jsdom does not lay out. */
const setBox = (element: Element, [x, y, width, height]: [number, number, number, number]) => {
  element.getBoundingClientRect = () => new DOMRect(x, y, width, height);
};

/** A calculator of 400 by 600, its screen and the first key that Pythagore presses. */
const createCalculator = () => {
  const calc = document.createElement('div');

  calc.innerHTML = '<div class="e-screen"></div><button data-key-id="digit-4">4</button>';
  setBox(calc, [0, 0, 400, 600]);
  setBox(calc.children[0] as Element, [0, 0, 400, 164]);
  setBox(calc.children[1] as Element, [0, 200, 100, 100]);

  return calc;
};

/** Renders the hook at a position of the demonstration. */
const renderCursors = ({
  calc = createCalculator() as HTMLElement | null,
  position = { momentIndex: 0, step: 0 } as DemoPosition
} = {}) => {
  const calcRef = { current: calc };

  return {
    calc,
    ...renderHook((props: DemoPosition) => useDemoCursors({ calcRef, position: props }), {
      initialProps: position
    })
  };
};

describe('useDemoCursors', () => {
  beforeEach(() => {
    vi.stubGlobal('ResizeObserver', undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('rests the two cursors on the screen while nobody types', () => {
    const { result } = renderCursors();

    expect(result.current.getCursors()).toEqual([
      { participantId: PYTHAGORE.id, position: { x: 0.05, y: 62 / 600 }, isAway: false },
      { participantId: HYPATIE.id, position: { x: 0.24, y: 104 / 600 }, isAway: false }
    ]);
  });

  it('sends the cursor of the author to the key, and leaves the other where it rests', () => {
    const { result, rerender } = renderCursors({ position: { momentIndex: 1, step: 0 } });
    const source = result.current;

    rerender({ momentIndex: 1, step: 1 });

    expect(result.current).toBe(source);
    expect(source.getCursors()).toEqual([
      { participantId: PYTHAGORE.id, position: { x: 0.1375, y: 250 / 600 }, isAway: false },
      { participantId: HYPATIE.id, position: { x: 0.24, y: 104 / 600 }, isAway: false }
    ]);
  });

  it('measures the places again when the calculator changes size, until it unmounts', () => {
    const { calc, result, unmount } = renderCursors();

    setBox(calc as HTMLElement, [0, 0, 800, 600]);
    window.dispatchEvent(new Event('resize'));
    expect(result.current.getCursors()[0]?.position.x).toBe(0.025);

    unmount();
    setBox(calc as HTMLElement, [0, 0, 400, 600]);
    window.dispatchEvent(new Event('resize'));
    expect(result.current.getCursors()[0]?.position.x).toBe(0.025);
  });

  it('shows no cursor without a calculator, or on one without a size', () => {
    expect(renderCursors({ calc: null }).result.current.getCursors()).toEqual([]);
    expect(
      renderCursors({ calc: document.createElement('div') }).result.current.getCursors()
    ).toEqual([]);
  });
});
