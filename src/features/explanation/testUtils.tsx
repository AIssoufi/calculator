import { screen } from '@testing-library/react';

import { prepareLazyChunk, renderWithStore } from '../../app/testUtils';
import { LazyChunk } from '../../components/LazyChunk';
import { LazyExplanationButton } from './lazy';
import { EXPLANATION_BUTTON_TEXTS } from './texts';

/**
 * Prepares a test file that renders the page of the solo calculator, whose screen loads the button
 * of the explanation on demand: loads it and renders it once, so that it shows at once in every
 * test. Otherwise its chunk could arrive in the middle of a test that does not wait for it, which
 * React reports on the console. Call it once, beside the `describe` of the file.
 */
export const prepareExplanationButton = () => {
  prepareLazyChunk(async () => {
    await import('./chunk');

    const { unmount } = renderWithStore({ ui: <LazyChunk chunk={LazyExplanationButton} /> });

    await screen.findByRole('button', { name: EXPLANATION_BUTTON_TEXTS.fr.rest });
    unmount();
  });
};
