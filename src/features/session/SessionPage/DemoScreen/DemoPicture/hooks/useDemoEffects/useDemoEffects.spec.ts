import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { createFakeRuntime, stubTokenStyles } from '../../../../../../effects/testUtils';
import { getEffectsRuntime } from '../../../../../../effects/runtime';
import type { EffectsRuntime } from '../../../../../../effects/engine/types';
import { HOVER_QUERY } from '../../../../constants';
import { stubMediaQueries } from '../../../testUtils';
import type { UseDemoEffectsParams } from './useDemoEffects';
import { useDemoEffects } from './useDemoEffects';

vi.mock(import('../../../../../../effects/runtime'), async importOriginal => ({
  ...(await importOriginal()),
  getEffectsRuntime: vi.fn(() => null)
}));

/** The keys of Pythagore in the second moment. */
const KEYS = ['digit-4', 'digit-8', 'operator-+', 'digit-3', 'digit-6', 'equals'];

/** Renders the hook on the keys of a calculator, and gives the identifiers of the lit ones. */
const renderEffects = (props: Partial<UseDemoEffectsParams> = {}) => {
  const calc = document.createElement('div');

  calc.innerHTML = [
    '<div class="e-screen"><span class="e-screen__result"></span></div>',
    ...KEYS.map(key => `<button data-key-id="${key}"></button>`)
  ].join('');

  const calcRef = { current: calc };
  const initialProps = { calcRef, momentIndex: 1, pressedCount: 0, isCalm: false, ...props };
  const rendered = renderHook(useDemoEffects, { initialProps });

  return {
    ...rendered,
    calc,
    update: (changes: Partial<UseDemoEffectsParams>) =>
      rendered.rerender({ ...initialProps, ...changes }),
    getLitKeys: () =>
      [...calc.querySelectorAll('.is-peer')].map(key => key.getAttribute('data-key-id'))
  };
};

describe('useDemoEffects', () => {
  let runtime: ReturnType<typeof createFakeRuntime>;

  beforeEach(() => {
    stubTokenStyles();
    stubMediaQueries([]);
    runtime = createFakeRuntime();
    vi.mocked(getEffectsRuntime).mockReturnValue(runtime as unknown as EffectsRuntime);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('lights the last key pressed until the next one, and nothing before the first', () => {
    const { update, getLitKeys, unmount } = renderEffects();

    expect(getLitKeys()).toEqual([]);

    update({ pressedCount: 1 });
    expect(getLitKeys()).toEqual(['digit-4']);

    update({ pressedCount: 2 });
    expect(getLitKeys()).toEqual(['digit-8']);

    update({ momentIndex: 2, pressedCount: 0 });
    expect(getLitKeys()).toEqual([]);

    update({ pressedCount: 6 });
    unmount();
    expect(getLitKeys()).toEqual([]);
  });

  it('plays the burst of a key and the line clear of « = », as a real session does', () => {
    const { update } = renderEffects({ pressedCount: 1 });

    expect(runtime.fx.burst).toHaveBeenCalled();
    expect(runtime.fx.lineClear).not.toHaveBeenCalled();

    update({ pressedCount: 6 });
    expect(runtime.fx.lineClear).toHaveBeenCalledOnce();
  });

  it('only lights the last key when nothing may move', () => {
    const { getLitKeys } = renderEffects({ pressedCount: 6, isCalm: true });

    expect(getLitKeys()).toEqual(['equals']);
    expect(runtime.fx.burst).not.toHaveBeenCalled();
    expect(runtime.fx.lineClear).not.toHaveBeenCalled();
  });

  it('puts the initial on the key where no cursor shows, and only there', () => {
    expect(renderEffects({ pressedCount: 1 }).calc).toHaveTextContent('P');

    stubMediaQueries([HOVER_QUERY]);
    expect(renderEffects({ pressedCount: 1 }).calc).toHaveTextContent('');
  });

  it('does nothing without a calculator', () => {
    expect(() => renderEffects({ calcRef: { current: null }, pressedCount: 1 })).not.toThrow();
  });
});
