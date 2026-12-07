import { fireEvent } from '@testing-library/react';

import { renderWithStore } from '../../../app/testUtils';
import { stubMatchMedia } from '../../effects/testUtils';
import { PageShortcuts } from './PageShortcuts';

describe('PageShortcuts', () => {
  beforeEach(() => {
    stubMatchMedia(false);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('renders nothing', () => {
    const { container } = renderWithStore({ ui: <PageShortcuts /> });

    expect(container).toBeEmptyDOMElement();
  });

  it('listens to the shortcuts of the page', () => {
    const { store } = renderWithStore({ ui: <PageShortcuts /> });

    fireEvent.keyDown(document.body, { key: 'h' });

    expect(store.getState().historyView.isSheetOpen).toBe(true);
  });
});
