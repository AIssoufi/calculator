import { act, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { renderWithStore } from '../../../../../../app/testUtils';
import { showToast } from '../../../../../toast/toastSlice';
import { DEMO_HINT } from '../../constants';
import { useDemoHint } from './useDemoHint';

/** A picture that answers a press with the hint. */
function Probe() {
  return (
    <button type="button" onClick={useDemoHint()}>
      Image
    </button>
  );
}

describe('useDemoHint', () => {
  it('says that nothing acts at a press, and takes the toast away as it unmounts', async () => {
    const { store, user, unmount } = renderWithStore({ ui: <Probe /> });

    expect(store.getState().toast.shown).toBeNull();

    await user.click(screen.getByRole('button'));
    expect(store.getState().toast.shown).toMatchObject({ message: DEMO_HINT, tone: 'neutral' });

    unmount();
    expect(store.getState().toast.shown).toBeNull();
  });

  it('leaves the toast of something else', () => {
    const { store, unmount } = renderWithStore({ ui: <Probe /> });

    act(() => {
      store.dispatch(showToast({ message: 'Copié' }));
    });
    unmount();

    expect(store.getState().toast.shown).toMatchObject({ message: 'Copié' });
  });
});
