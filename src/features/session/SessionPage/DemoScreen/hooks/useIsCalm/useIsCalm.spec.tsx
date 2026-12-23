import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { renderWithStore } from '../../../../../../app/testUtils';
import { chooseEffectsSetting } from '../../../../../effects/effectsSlice';
import { stubMatchMedia } from '../../../../../effects/testUtils';
import { useIsCalm } from './useIsCalm';

/** Writes what the hook gives. */
function Probe() {
  return <output>{String(useIsCalm())}</output>;
}

describe('useIsCalm', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('lets the demonstration move by default, and in a browser that cannot tell', () => {
    const { container } = renderWithStore({ ui: <Probe /> });

    expect(container).toHaveTextContent('false');
  });

  it('follows the setting of the effects', () => {
    const { container, store } = renderWithStore({ ui: <Probe /> });

    act(() => {
      store.dispatch(chooseEffectsSetting('off'));
    });
    expect(container).toHaveTextContent('true');

    act(() => {
      store.dispatch(chooseEffectsSetting('full'));
    });
    expect(container).toHaveTextContent('false');
  });

  it('follows the system that asks for less motion, until it unmounts', () => {
    const query = stubMatchMedia(true);
    const { container, unmount } = renderWithStore({ ui: <Probe /> });

    expect(container).toHaveTextContent('true');

    act(() => query.change(false));
    expect(container).toHaveTextContent('false');

    unmount();
    expect(query.listenerCount()).toBe(0);
  });
});
